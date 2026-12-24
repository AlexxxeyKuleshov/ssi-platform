import { Order } from "./Workspace";
import { standKey, readStands } from "./projects";
import { defaults } from "./projects";
import type { Project } from "./projects";
import { useState } from "react";
import {
  FlaskConical,
  Code2,
  Rocket,
  Layers,
  ChevronRight,
  Folder,
  Network,
} from "lucide-react";
import { services, type Resource } from "./model";
import { t } from "./preferences";
import "./stands.css";

const colors = [
  "var(--blue)",
  "#19b59e",
  "#f4a342",
  "#ab83ef",
  "#f27088",
  "#56bcd8",
  "#86bb57",
  "#be7598",
  "#a49b64",
  "#8695ac",
];
const metrics = ["cpu", "ram", "disk"] as const;
const labels = {
  cpu: "vCPU",
  ram: "RAM",
  disk: t("Диск", "Disk"),
};
function capacity(r: Resource, key: (typeof metrics)[number]) {
  const i = services.findIndex((s) => s.name === r.service);
  if (
    [6, 8, 9].includes(i) ||
    ([2, 3].includes(i) && key !== "disk") ||
    (i === 7 && key !== "ram")
  )
    return 0;
  const nodes = r.workers
    ? 1 + r.workers
    : r.settings?.mode === "Replica Set × 3"
      ? 3
      : 1;
  return nodes * (r[key] || 0);
}
function Usage({ items }: { items: Resource[] }) {
  const [metric, pick] = useState<(typeof metrics)[number]>("cpu");
  const values = services
    .map((s) => ({
      name: s.name,
      value: items
        .filter((r) => r.service === s.name)
        .reduce((sum, r) => sum + capacity(r, metric), 0),
    }))
    .filter((s) => s.value)
    .sort((a, b) => b.value - a.value);
  const total = values.reduce((sum, s) => sum + s.value, 0);
  let offset = 0;
  const stops = values.map(({ value }, i) => {
    const start = offset;
    offset += (value * 360) / total;
    return colors[i % colors.length] + " " + start + "deg " + offset + "deg";
  });
  return (
    <div className="standUsage">
      <strong>{t("Состав проекта", "Project breakdown")}</strong>
      <div className="standModes">
        {metrics.map((m) => (
          <button key={m} aria-pressed={metric === m} onClick={() => pick(m)}>
            {labels[m]}
          </button>
        ))}
      </div>
      <div
        className="standRing"
        style={{
          background: total
            ? "conic-gradient(" + stops.join(",") + ")"
            : "var(--line)",
        }}
      >
        <div>
          <strong>{total}</strong>
          {metric === "cpu" ? "vCPU" : "GiB"}
        </div>
      </div>
      {values.map(({ name, value }, i) => (
        <div className="standLegend" key={name}>
          <i style={{ background: colors[i % colors.length] }} />
          {name}
          <b>{value}</b>
        </div>
      ))}
      {
        <p>
          {t(
            "По заявкам, без повторного учёта квот внутри кластера.",
            "Requested capacity, excluding nested cluster quotas.",
          )}
        </p>
      }
    </div>
  );
}
function NodeCard({ r }: { r: Resource }) {
  const Icon = services.find((s) => s.name === r.service)?.icon || Layers;
  return (
    <div className="standNode">
      <Icon size={20} />
      <div>
        <strong>{r.name}</strong>
        <small>
          {r.service} · {r.provider}
        </small>
      </div>
    </div>
  );
}
function Graph({ items }: { items: Resource[] }) {
  const children = new Map<string, Resource[]>();
  const roots = items.filter((r) => {
    const parent = r.cluster || r.backup;
    if (
      !parent ||
      !items.some(
        (x) =>
          x.name === parent &&
          x.service === (r.cluster ? "Kubernetes" : "MinIO"),
      )
    )
      return true;
    const group = children.get(parent) || [];
    group.push(r);
    children.set(parent, group);
    return false;
  });
  return (
    <div className="standMap">
      <strong>
        <Network size={18} />
        {t("Связи ресурсов", "Resource connections")}
      </strong>
      {!children.size && (
        <p>
          {t(
            "Между ресурсами пока нет настроенных связей.",
            "No connections configured between these resources yet.",
          )}
        </p>
      )}
      {roots
        .sort(
          (a, b) => Number(children.has(b.name)) - Number(children.has(a.name)),
        )
        .map((r) => {
          const group = children.get(r.name);
          return (
            <div
              className={group ? "standTree linked" : "standTree"}
              key={r.id}
            >
              <NodeCard r={r} />
              {group && (
                <div className="standBranches">
                  {group.map((child) => (
                    <div key={child.id}>
                      <small>
                        {child.cluster
                          ? t("Размещён в кластере", "Runs in cluster")
                          : t("Сохраняет копии в MinIO", "Backs up to MinIO")}
                      </small>
                      <NodeCard r={child} />
                    </div>
                  ))}
                </div>
              )}
              {(r.cluster || r.backup) && (
                <small>
                  {r.cluster
                    ? t("Кластер", "Cluster")
                    : t("Резервные копии", "Backups")}{" "}
                  → {r.cluster || r.backup}
                </small>
              )}
            </div>
          );
        })}
    </div>
  );
}
export function Stands({
  rows,
  route,
  projects,
  create,
}: {
  rows: Resource[];
  route: string[];
  projects: Project[];
  create: (project: Project, items: Resource[]) => boolean;
}) {
  const browse = route[0] === "stands";
  const target = route[0] === "stacks" ? "stacks" : "catalog";
  const base = browse ? "#console/stands" : "#console/" + target + "/+";
  const [custom, setCustom] = useState(() => {
    try {
      return readStands();
    } catch {
      return [];
    }
  });
  const [standError, setStandError] = useState("");
  const envs = Array.from(
    new Set([...defaults.keys(), ...custom, ...projects.map((p) => p.env)]),
  );
  const code = route[browse ? 1 : 2];
  const env = envs.find((e) => encodeURIComponent(e) === code);
  const list = projects.filter((p) => p.env === env);
  const project = browse
    ? list.find((p) => encodeURIComponent(p.name) === route[2])
    : undefined;
  const path = base + "/" + encodeURIComponent(env || "");
  const label = env && (defaults.get(env) || env);
  const href = (name: string) =>
    (browse ? path : "#console/" + target) + "/" + encodeURIComponent(name);
  if (env && route.slice(browse ? 2 : 3).join("/") === "+/new")
    return (
      <>
        <div className="standPath">
          <a href={path}>← {label}</a>
        </div>
        <h2>{t("Новый проект", "New project")}</h2>
        <Order
          creating
          rows={rows}
          index={-1}
          projectInfo={{ name: "", env }}
          submit={(items, name) => {
            if (create({ name, env }, items))
              location.hash =
                "#console/stands/" +
                encodeURIComponent(env) +
                "/" +
                encodeURIComponent(name);
          }}
        />
      </>
    );
  if (!env)
    return (
      <div className="standStart">
        <h2>
          {browse
            ? t("Стенды", "Environments")
            : t("Выберите стенд", "Select environment")}
        </h2>
        <p>
          {browse
            ? t(
                "Выберите стенд, чтобы посмотреть проекты",
                "Select an environment to explore projects",
              )
            : t("Стенд → Проект → ", "Environment → Project → ") +
              (target === "stacks"
                ? t("Конструктор", "Builder")
                : t("Каталог сервисов", "Service catalog"))}
        </p>
        <div className="standGrid">
          {envs.map((e, i) => {
            const Icon = [FlaskConical, Code2, Rocket][i] || Layers;
            return (
              <a href={base + "/" + encodeURIComponent(e)} key={e}>
                <Icon size={28} />
                <strong>{defaults.get(e) || e}</strong>
                <small>
                  {t("Проекты", "Projects")} ·{" "}
                  {projects.filter((p) => p.env === e).length}
                </small>
              </a>
            );
          })}
        </div>
        <details>
          <summary>{t("+ Свой стенд", "+ Custom environment")}</summary>
          <form
            className="standCreate"
            onSubmit={(e) => {
              e.preventDefault();
              const name = String(
                new FormData(e.currentTarget).get("stand"),
              ).trim();
              if (!name)
                return setStandError(
                  t("Введите название стенда", "Enter an environment name"),
                );
              try {
                const saved = readStands();
                if (
                  [...envs, ...saved].some(
                    (e) => e.toLowerCase() === name.toLowerCase(),
                  )
                )
                  return setStandError(
                    t(
                      "Стенд с таким названием уже существует",
                      "Environment already exists",
                    ),
                  );
                const next = [...saved, name];
                localStorage.setItem(standKey, JSON.stringify(next));
                setCustom(next);
                location.hash = base + "/" + encodeURIComponent(name);
              } catch {
                setStandError(
                  t("Не удалось сохранить стенд", "Could not save environment"),
                );
              }
            }}
          >
            <label>
              {t("Название стенда", "Environment name")}
              <input
                name="stand"
                required

                placeholder="staging"

                onChange={() => setStandError("")}
              />
            </label>
            <button className="btn small">
              {t("Создать стенд", "Create environment")}
            </button>
          </form>
          {standError && <p role="alert">{standError}</p>}
        </details>
      </div>
    );
  const items = rows.filter(
    (r) => r.env === env && r.project === project?.name,
  );
  return (
    <>
      <div className="standPath">
        <a href={base}>{t("Стенды", "Environments")}</a>
        <ChevronRight size={14} />
        {project ? <a href={path}>{label}</a> : label}
      </div>
      <h2>{project ? project.name : label}</h2>
      {project ? (
        <>
          <div className="resourceActions">
            <a href={"#console/catalog/" + encodeURIComponent(project.name)}>
              {t("+ Ресурс", "+ Resource")}
            </a>
            <a href={"#console/stacks/" + encodeURIComponent(project.name)}>
              {t("Конструктор", "Builder")}
            </a>
          </div>
          {items.length ? (
            <div className="standLayout">
              <Graph items={items} />
              <Usage items={items} />
            </div>
          ) : (
            <p>
              {t(
                "В проекте ещё нет ресурсов",
                "No resources in this project yet",
              )}
            </p>
          )}
        </>
      ) : (
        <>
          <a className="btn small newProject" href={path + "/+/new"}>
            {t("Создать проект", "Create project")}
          </a>
          {list.length > 0 && <h3>{t("Проекты", "Projects")}</h3>}
          {list.map(({ name }) => (
            <a className="standProject" key={name} href={href(name)}>
              <Folder size={20} />
              <strong>{name}</strong>
              <ChevronRight size={16} />
            </a>
          ))}
        </>
      )}
    </>
  );
}
