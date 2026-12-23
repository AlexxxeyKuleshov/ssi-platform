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
const slug = "[a-z][a-z0-9-]{0,38}[a-z0-9]";
const child = (i: number) => [6, 8, 9].includes(i);

const unique = (values: string[]) => [...new Set(values)];
export const environments = (rows: Resource[]) =>
  unique(["dev", "test", "prod", ...rows.map((r) => r.env)]);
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
  submit,
}: {
  rows: Resource[];
  index: number;
  submit: (items: Resource[]) => void;
}) {
  const bundle = index === -1;
  const [saved, setSaved] = useState(templates),
    [items, setItems] = useState(bundle ? presets[0].items : [index]),
    [error, setError] = useState(""),
    [title, setTitle] = useState(""),
    [environment, setEnvironment] = useState(() => load().env || "dev"),
    [selectedProject, chooseProject] = useState(""),
    [parent, setParent] = useState("");
  const cluster = items.includes(5),
    attached = items.some(child) && !cluster;
  const candidates = rows.filter((r) => r.workers && ready(r, Date.now()));
  const target = candidates.find((r) => r.id === parent) || candidates[0];

  const list = [...presets, ...saved];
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
        const created = Date.now(),
          base = get("name"),
          group = get("project") || base;
        if (!items.length || (attached && !target))
          return setError(
            t(
              "Проверьте состав стенда и кластер",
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
          order: bundle
            ? {
                id: String(created),
                name: base,
                template:
                  list.find(
                    (v) =>
                      v.items.length === items.length &&
                      v.items.every((x) => items.includes(x)),
                  )?.name ?? "",
              }
            : undefined,
          id: created + "-" + i,
          service: services[i].name,
          provider: attached ? target.provider : get("provider"),
          env: attached ? target.env : get("env"),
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
        submit(next);
      }}
    >
      {bundle && (
        <div className="wide">
          <div className="resourceActions">
            {list.map((v) => (
              <button
                type="button"
                key={v.name}
                onClick={() => {
                  setItems(v.items);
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
                  onChange={() =>
                    setItems(
                      items.includes(i)
                        ? items.filter((j) => j !== i)
                        : [...items, i],
                    )
                  }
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
      <label>
        {bundle
          ? t("Название стенда", "Stack name")
          : t("Имя ресурса", "Resource name")}
        <input
          name="name"
          required
          pattern={slug}
          placeholder={cluster ? "team-k8s" : "orders-dev"}
          title="2–40: a–z, 0–9, -"
        />
      </label>
      <label>
        {t("Проект", "Project")}
        <select
          value={selectedProject}
          name={selectedProject === "+" ? undefined : "project"}
          onChange={(e) => chooseProject(e.target.value)}
        >
          <option value="">{t("По названию заказа", "Use order name")}</option>
          {unique(rows.map(project))
            .filter((n) => n !== t("Без проекта", "Unassigned"))
            .map((n) => (
              <option key={n}>{n}</option>
            ))}
          <option value="+">{t("+ Новый проект", "+ New project")}</option>
        </select>
      </label>
      {selectedProject === "+" && (
        <label>
          {t("Название проекта", "Project name")}
          <input
            name="project"
            required
            pattern={slug}
            placeholder="payments"
          />
        </label>
      )}
      {attached ? (
        candidates.length ? (
          <label className="wide">
            {t("Активный кластер", "Active cluster")}
            <select
              onChange={(e) => setParent(e.target.value)}
              value={target.id}
            >
              {candidates.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {project(r)} / {r.env} · {r.provider}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <a className="wide" href="#console/order/5">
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
              defaultValue={cluster ? "Local" : load().provider}
            >
              {[...providers, "Local"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            {t("Окружение", "Environment")}
            <select
              name={environment ? "env" : undefined}
              value={environment}
              onChange={(e) => setEnvironment(e.target.value)}
            >
              {environments(rows).map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
              <option value="">
                {t("+ Создать окружение", "+ Create environment")}
              </option>
            </select>
          </label>
          {!environment && (
            <label>
              {t("Название окружения", "Environment name")}
              <input
                name="env"
                required
                pattern={slug}
                placeholder="staging"
                title={t(
                  "От 2 до 40 символов, строчные латинские буквы, цифры и дефисы",
                  "2–40 lowercase Latin letters, digits and hyphens",
                )}
              />
            </label>
          )}
        </>
      )}
      {items.map((i) => (
        <fieldset className="serviceOptions wide" key={i}>
          <legend>
            {services[i].name}{" "}
            {i === 5 && t("· параметры на узел", "· per node")}
          </legend>
          {options[i].map(([key, label, values]) => (
            <label key={key}>
              {label}
              <select
                name={i + "-" + key}
                defaultValue={key === "workers" ? 2 : undefined}
              >
                {values.map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          ))}
        </fieldset>
      ))}
      {error && <p role="alert">{error}</p>}
      <button disabled={!items.length || (attached && !target)} className="btn">
        {t("Создать заявку", "Submit request")} <ArrowRight size={16} />
      </button>
    </form>
  );
}
export function Quota({ rows }: { rows: Resource[] }) {
  const totals = rows.filter((r) => r.service !== "Namespace");
  return (
    <div className="quotas">
      {(["cpu", "ram", "disk"] as const).map((k, i) => {
        const used = totals.reduce(
            (sum, r) => sum + r[k] * ((r.workers || 0) + 1),
            0,
          ),
          limit = [64, 128, 2048][i];
        return (
          <label key={k}>
            {["vCPU", "RAM · GiB", "SSD · GiB"][i]} · {used} / {limit}
            <progress max={limit} value={used} />
          </label>
        );
      })}
    </div>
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
    (x) => x.service === "MinIO" && ready(x, Date.now()),
  );
  return (
    <div className="manage">
      <p>
        {project(r)} / {r.env} {r.cluster && " · " + r.cluster}{" "}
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
            <a href="#console/order/2">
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
