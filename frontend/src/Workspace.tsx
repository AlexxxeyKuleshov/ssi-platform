import { defaults, readStands, standLabel } from "./projects";
import type { Project } from "./projects";
import { useQuote } from "./Finance";
import { options } from "./options";
import { useState } from "react";
import { Boxes, ArrowRight } from "lucide-react";
import {
  projectName as project,
  services,
  providers,
  ready,
  type Resource,
} from "./model";
import { load, t } from "./preferences";
import { scoped } from "./auth";
import "./workspace.css";

const presets = [
  { name: "Backend", items: [0, 7, 2] },
  { name: "GitOps", items: [5, 9, 8] },
  { name: "Data", items: [1, 7, 3] },
];
const slug = "[a-z][a-z0-9\\-]{0,38}[a-z0-9]";
const child = (i: number) => [6, 8, 9].includes(i);

function templates() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(scoped("ssi.templates")) || "[]",
    );
    if (Array.isArray(saved))
      return saved.filter(
        (v) =>
          typeof v?.name === "string" &&
          Array.isArray(v.items) &&
          v.items.length &&
          v.items.every((i: number) => Number.isInteger(i) && services[i]),
      ) as typeof presets;
  } catch {}
  return [];
}
export function Order({
  rows,
  index,
  projectInfo,
  projects = [],
  creating = false,
  submit,
}: {
  rows: Resource[];
  index: number;
  projectInfo?: Project;
  projects?: Project[];
  creating?: boolean;
  submit: (items: Resource[], projectName: string) => void;
}) {
  const [skip, setSkip] = useState(false);
  const { fields, quote } = useQuote();
  const bundle = index === -1;
  const [saved, setSaved] = useState(templates),
    [items, setItems] = useState(bundle ? [] : [index]),
    [error, setError] = useState(""),
    [title, setTitle] = useState(""),
    [parent, setParent] = useState("");
  const [choice, choose] = useState(
    projectInfo
      ? encodeURIComponent(projectInfo.name)
      : projects.length
        ? ""
        : "+",
  );
  const [env, setEnv] = useState("dev");
  const [stands] = useState(() => {
    let saved: string[] = [];
    try {
      saved = readStands();
    } catch {}
    return [
      ...new Set([...defaults.keys(), ...saved, ...projects.map((p) => p.env)]),
    ];
  });
  const newProject = !creating && choice === "+";
  const current = creating
    ? projectInfo
    : projects.find((p) => encodeURIComponent(p.name) === choice);
  const selectedProject = current?.name ?? "";
  const environment = current?.env ?? env;
  const cluster = items.includes(5),
    attached = items.some(child) && !cluster;
  const candidates = rows.filter(
    (r) =>
      r.env === environment &&
      project(r) === selectedProject &&
      r.workers &&
      ready(r, Date.now()),
  );
  const target = candidates.find((r) => r.id === parent) || candidates[0];

  const list = [...presets, ...saved];
  const [picked, pick] = useState("");
  const selected = list.find((v) => v.name === picked);
  const warn = () =>
    setError(t("Не удалось сохранить данные", "Could not save data"));
  function save() {
    const name = title.trim();
    if (!name || !items.length || list.some((v) => v.name === name))
      return setError(
        t(
          "Выберите сервисы и уникальное имя шаблона",
          "Choose services and a unique template name",
        ),
      );
    const next = [...saved, { name, items }];
    try {
      localStorage.setItem(scoped("ssi.templates"), JSON.stringify(next));
      setSaved(next);
      pick(name);
      setTitle("");
      setError("");
    } catch {
      warn();
    }
  }
  return (
    <form
      className="order"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget),
          get = (k: string) => String(data.get(k) || "").trim();
        const group = creating || newProject ? get("project") : selectedProject;
        if (newProject && projects.some((p) => p.name === group))
          return setError(t("Имя проекта занято", "Project name taken"));
        if (!group)
          return setError(
            t("Введите название проекта", "Enter a project name"),
          );
        if (skip) return submit([], group);
        const created = Date.now(),
          base = creating
            ? (group
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "")
                .slice(0, 32) || "project") +
              "-" +
              created.toString(36)
            : get("name");
        if (!items.length || (attached && !target))
          return setError(
            t(
              "Проверьте состав заказа и кластер",
              "Check services and cluster",
            ),
          );
        const nameFor = (i: number) =>
          bundle ? base + "-" + services[i].tag.toLowerCase() : base;
        const next = items.map((i): Resource => ({
          name: nameFor(i),
          settings: Object.fromEntries(
            options[i].map(([k]) => [k, get(i + "-" + k)]),
          ),
          project: group,
          explicitProject: true,
          order: bundle
            ? {
                id: String(created),
                name: base,
                template: selected?.name ?? "",
              }
            : undefined,
          id: created + "-" + i,
          service: services[i].name,
          provider: attached ? target.provider : get("provider"),
          env: environment,
          workers: i === 5 ? Number(get(i + "-workers")) : undefined,
          cluster: child(i) ? (cluster ? nameFor(5) : target.name) : undefined,
          retention: i === 8 ? Number(get(i + "-days")) : undefined,
          cpu: Number(get(i + "-cpu")),
          ram: Number(get(i + "-ram")),
          disk: i === 6 ? 0 : Number(get(i + "-disk")),
          created,
          startsAt: cluster && child(i) ? created + 9000 : undefined,
          drift: false,
          failSSH: data.has("failSSH"),
        }));
        if (
          next.some(
            (n) =>
              rows.some((r) => r.name === n.name) ||
              (n.name.startsWith("kube-") && n.service === "Namespace") ||
              (n.service === "Namespace" && n.name === "default"),
          )
        )
          return setError(
            t("Имя занято или зарезервировано", "Name taken or reserved"),
          );
        if (
          load().confirmOrder &&
          !window.confirm(
            t("Отправить заявку в проект", "Submit order to project") +
              " " +
              group +
              "?" +
              "\n" +
              next
                .map((r) => r.name + " · " + r.service + " · " + r.env)
                .join("\n"),
          )
        )
          return;
        submit(next, group);
      }}
    >
      {creating ? (
        <>
          <label className="wide">
            {t("Название проекта", "Project name")}
            <input name="project" required placeholder="Payments" autoFocus />
          </label>
          <label className="wide skipResources">
            <input
              type="checkbox"
              checked={skip}
              onChange={(e) => {
                setSkip(e.target.checked);
                setError("");
              }}
            />
            {t("Пропустить добавление ресурсов", "Skip adding resources")}
          </label>
        </>
      ) : (
        <>
          <label className="wide">
            {t("Проект", "Project")}
            <select
              required
              value={choice}
              onChange={(e) => {
                choose(e.target.value);
                setParent("");
                setError("");
              }}
            >
              <option value="" disabled>
                {t("Выберите проект", "Select project")}
              </option>
              {projects.map((p) => (
                <option key={p.name} value={encodeURIComponent(p.name)}>
                  {p.name} · {standLabel(p.env)}
                </option>
              ))}
              <option value="+">{t("+ Новый проект", "+ New project")}</option>
            </select>
          </label>
          {newProject && (
            <>
              <label>
                {t("Название проекта", "Project name")}
                <input name="project" required placeholder="Payments" />
              </label>
              <label>
                {t("Стенд", "Environment")}
                <select value={env} onChange={(e) => setEnv(e.target.value)}>
                  {stands.map((s) => (
                    <option key={s} value={s}>
                      {standLabel(s)}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </>
      )}
      <fieldset className="wide orderFields" disabled={skip}>
        {bundle && (
          <div className="wide">
            <strong>{t("Шаблоны", "Templates")}</strong>
            <div className="resourceActions">
              {list.map((v) => (
                <button
                  type="button"
                  key={v.name}
                  aria-pressed={selected?.name === v.name}
                  onClick={() => {
                    const clear = selected?.name === v.name;
                    pick(clear ? "" : v.name);
                    setItems(clear ? [] : v.items);
                    setError("");
                  }}
                >
                  <Boxes size={16} />
                  {v.name}
                </button>
              ))}
            </div>
            <div className="pick">
              {services.map((s, i) => (
                <label key={s.tag}>
                  <input
                    type="checkbox"
                    checked={items.includes(i)}
                    onChange={() => {
                      pick("");
                      setItems(
                        items.includes(i)
                          ? items.filter((j) => j !== i)
                          : [...items, i],
                      );
                    }}
                  />
                  {s.name}
                </label>
              ))}
            </div>
            <div className="resourceActions">
              <input
                placeholder={t("Имя нового шаблона", "New template name")}
                value={title}
                maxLength={32}
                onChange={(e) => setTitle(e.target.value)}
              />
              <button type="button" onClick={save}>
                {t("Сохранить состав", "Save selection")}
              </button>
            </div>
          </div>
        )}
        {!creating && (
          <label>
            {bundle
              ? t("Название заказа", "Order name")
              : t("Имя ресурса", "Resource name")}
            <input
              name="name"
              required
              pattern={slug}
              placeholder={cluster ? "team-k8s" : "orders-dev"}
              title="2–40: a–z, 0–9, -"
            />
          </label>
        )}
        {!items.length ? null : attached ? (
          candidates.length ? (
            <label className="wide">
              {t("Активный кластер", "Active cluster")}
              <select
                onChange={(e) => setParent(e.target.value)}
                value={target.id}
              >
                {candidates.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · {project(r)} / {standLabel(r.env)} · {r.provider}
                  </option>
                ))}
              </select>
            </label>
          ) : !creating && !choice ? null : creating ||
            (newProject && bundle) ? (
            <p className="wide">
              {t(
                "Добавьте Kubernetes в состав проекта для выбранных сервисов",
                "Add Kubernetes to host these services",
              )}
            </p>
          ) : (
            <a
              className="wide"
              href={
                "#console/order/5" +
                (selectedProject && selectedProject !== "+"
                  ? "/" + encodeURIComponent(selectedProject)
                  : "")
              }
            >
              {t(
                "Сначала создайте кластер и дождитесь готовности",
                "Create a cluster and wait until it is ready",
              )}{" "}
              →
            </a>
          )
        ) : (
          <>
            <label>
              {t("Провайдер", "Provider")}
              <select
                name="provider"
                defaultValue={cluster ? "Local" : providers[0]}
              >
                {[...providers, "Local"].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {items.map(fields)}
        {items.length > 0 && !skip && quote(items)}
      </fieldset>
      <div className="wide checkout">
        {error && <p role="alert">{error}</p>}
        <button
          disabled={!skip && (!items.length || (attached && !target))}
          className="btn"
        >
          {creating
            ? t("Добавить проект", "Add project")
            : t("Создать заявку", "Submit request")}{" "}
          <ArrowRight size={16} />
        </button>
      </div>
    </form>
  );
}
function manifest(r: Resource) {
  if (r.workers)
    return [
      "kind: Cluster",
      "apiVersion: kind.x-k8s.io/v1alpha4",
      "nodes:",
      "- role: control-plane",
      ...Array(r.workers).fill("- role: worker"),
      "",
    ].join("\n");
  return JSON.stringify(
    {
      apiVersion: "v1",
      kind: "List",
      items: [
        { apiVersion: "v1", kind: "Namespace", metadata: { name: r.name } },
        {
          apiVersion: "v1",
          kind: "ResourceQuota",
          metadata: { name: "ssi-quota", namespace: r.name },
          spec: {
            hard: {
              "limits.cpu": String(r.cpu),
              "limits.memory": r.ram + "Gi",
              ...(r.settings?.pods ? { pods: r.settings.pods } : {}),
            },
          },
        },
      ],
    },
    null,
    2,
  );
}
export function Manage({
  r,
  rows,
  patch,
}: {
  r: Resource;
  rows: Resource[];
  patch: (changes: Partial<Resource>) => void;
}) {
  const ns = r.service === "Namespace";
  const update = (changes: Partial<Resource>, message: string) =>
    patch({
      ...changes,
      history: [
        new Date().toLocaleString() + " · " + message,
        ...(r.history || []),
      ].slice(0, 20),
    });
  const stores = rows.filter(
    (x) =>
      x.project === r.project &&
      x.env === r.env &&
      x.service === "MinIO" &&
      ready(x, Date.now()),
  );
  return (
    <div className="manage">
      <p>
        {project(r)} / {standLabel(r.env)} {r.cluster && " · " + r.cluster}{" "}
        {r.workers && " · 1 control plane + " + r.workers + " workers"}{" "}
        {r.retention &&
          " · " + r.retention + t(" дн. метрик", " days of metrics")}
      </p>
      {r.drift ? (
        <div className="drift">
          {t(
            "Возможная причина — ручное изменение CPU у провайдера. Сверьте журнал изменений. Если нагрузка выросла, примите новую конфигурацию. Если изменение случайное, верните исходную.",
            "Possible manual CPU change. Review the provider log, then accept the change or restore the request.",
          )}
          <div className="resourceActions">
            {[r.cpu, r.cpu + 2].map((cpu) => (
              <button
                key={cpu}
                onClick={() => update({ cpu, drift: false }, "CPU → " + cpu)}
              >
                {cpu === r.cpu
                  ? t("Вернуть", "Restore")
                  : t("Принять", "Accept")}{" "}
                {cpu} vCPU
              </button>
            ))}
          </div>
        </div>
      ) : (
        !!r.cpu && (
          <div className="resourceActions">
            {t("Масштабирование", "Scale")} · {r.workers ? "workers" : "vCPU"}{" "}
            {[-1, 1].map((delta) => {
              const n = (r.workers || r.cpu) + delta;
              return (
                <button
                  key={delta}
                  disabled={n < 1 || n > (r.workers ? 8 : 32)}
                  onClick={() =>
                    update(
                      r.workers ? { workers: n } : { cpu: n },
                      (r.workers ? "Workers" : "CPU") + " → " + n,
                    )
                  }
                >
                  {delta > 0 ? "+1" : "−1"}
                </button>
              );
            })}
          </div>
        )
      )}
      {(r.workers || ns) && (
        <div className="resourceActions">
          <a
            download={r.name + (ns ? ".json" : ".yaml")}
            href={
              "data:text/plain;charset=utf-8," + encodeURIComponent(manifest(r))
            }
          >
            {ns ? "Namespace + ResourceQuota ↓" : "kind YAML ↓"}
          </a>
          <small>
            {ns
              ? t(
                  "Применять в выбранном контексте kubectl",
                  "Apply in the selected kubectl context",
                )
              : t(
                  "Локальная схема узлов без лимитов CPU, RAM и диска",
                  "Local node layout without CPU, RAM or disk limits",
                )}
          </small>
        </div>
      )}
      {["PostgreSQL", "MongoDB"].includes(r.service) && (
        <div className="resourceActions">
          {stores.length ? (
            <label>
              {t("Назначение резервных копий", "Backup target")}
              <select
                value={r.backup || ""}
                onChange={(e) =>
                  update(
                    { backup: e.target.value },
                    "S3 → " + (e.target.value || "—"),
                  )
                }
              >
                <option value="">—</option>
                {stores.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.provider} / {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <a href={"#console/order/2/" + encodeURIComponent(r.project)}>
              {t("Заказать MinIO для бэкапов", "Order MinIO for backups")}
            </a>
          )}
        </div>
      )}
      {r.history?.map((s, i) => (
        <small key={i}>{s}</small>
      ))}
    </div>
  );
}
