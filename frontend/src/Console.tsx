import { standLabel } from "./projects";
import { readProjects, projectKey, type Project } from "./projects";
import { Stands } from "./Stands";
import { Network, CalendarDays } from "lucide-react";
import { Finance } from "./Finance";
import { Wallet } from "lucide-react";
import { summary } from "./options";
import { Sky } from "./Sky";
import { folders } from "./model";
import { Check, Folder, FolderOpen } from "lucide-react";
import { Order, Manage } from "./Workspace";
import { Pipeline } from "./Pipeline";
import { t, en } from "./preferences";
import { Header } from "./Chrome";
import { useEffect, useMemo, useState } from "react";
import {
  Boxes,
  Layers,
  Plus,
  ChevronDown,
  LayoutDashboard,
  ArrowLeft,
} from "lucide-react";

import {
  services,
  steps,
  ready,
  key,
  readRows,
  failed,
  phase,
  stages,
  type Resource,
} from "./model";

const tabs = [
  ["", t("Ресурсы", "Resources"), LayoutDashboard],
  ["stands", t("Стенды", "Environments"), Network],
  ["catalog", t("Каталог сервисов", "Service catalog"), Boxes],
  ["stacks", t("Конструктор", "Builder"), Layers],
] as const;

const directions = new Map([
  ["desc", t("Сначала новые", "Newest first")],
  ["asc", t("Сначала старые", "Oldest first")],
]);
const dateFormat = new Intl.DateTimeFormat(en ? "en-GB" : "ru-RU", {
  dateStyle: "short",
  timeStyle: "short",
});

export function Console({ route }: { route: string[] }) {
  const [rows, update] = useState(readRows),
    [now, tick] = useState(Date.now);
  const [direction, setDirection] = useState("desc"),
    [open, expand] = useState(""),
    [error, warn] = useState("");
  const [unfold, setUnfold] = useState<string[]>([]);
  const [limit, more] = useState(25);
  function reveal(r: Resource) {
    setDirection("desc");
    setUnfold([r.project]);
    expand(r.id);
    more(25);
    location.hash = "console";
  }

  function persist(next: Resource[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      update(next);
      warn("");
      return true;
    } catch {
      warn(t("Не удалось сохранить изменения", "Changes could not be saved"));
      return false;
    }
  }
  const page = ["order", "catalog", "stacks", "finance", "stands"].includes(
    route[0],
  )
    ? route[0]
    : "";
  const [projects, setProjects] = useState(() => readProjects(rows));
  function createProject(p: Project, items: Resource[]) {
    if (projects.some((x) => x.name === p.name)) {
      warn(t("Имя проекта занято", "Project name taken"));
      return false;
    }
    try {
      const next = [...projects, p];
      if (items.length) {
        if (!persist([...items, ...rows])) return false;
      } else localStorage.setItem(projectKey, JSON.stringify(next));
      setProjects(next);
      warn("");
      return true;
    } catch {
      warn(t("Не удалось сохранить проект", "Could not save project"));
      return false;
    }
  }
  const active = projects.find(
    (p) => encodeURIComponent(p.name) === route[page === "order" ? 2 : 1],
  );
  const selected = active?.name || "";
  const suffix = selected ? "/" + encodeURIComponent(selected) : "";
  const service = services[Number(route[1])];
  const groups = useMemo(
    () =>
      folders(rows)
        .map(([id, members]) => ({
          id,
          members,
          changed: members.reduce(
            (latest, r) =>
              Math.max(
                latest,
                r.created || 0,
                r.retriedAt || 0,
                r.updatedAt || 0,
              ),
            0,
          ),
        }))
        .sort((a, b) => {
          if (!a.changed || !b.changed)
            return Number(!a.changed) - Number(!b.changed);
          return direction === "asc"
            ? a.changed - b.changed
            : b.changed - a.changed;
        }),
    [rows, direction],
  );
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    warn("");
  }, [page, service]);
  useEffect(() => {
    if (page || !open) return;
    const id = requestAnimationFrame(() =>
      document
        .getElementById("resource-" + open)
        ?.scrollIntoView({ block: "center" }),
    );
    return () => cancelAnimationFrame(id);
  }, [page, open]);
  return (
    <div className="console">
      <Header inside />
      <div className="cloudScene" aria-hidden="true">
        <Sky />
      </div>

      <main className="wrap dashboard">
        <aside>
          {tabs.map(([id, text, Icon]) => (
            <a
              key={id}
              className={
                (page === "finance" ? "" : page) === id ? "active" : ""
              }
              href={"#console/" + id}
            >
              <Icon size={19} />
              {text}
            </a>
          ))}
        </aside>
        <section>
          {error && <p role="alert">{error}</p>}
          {page === "stands" ? (
            <Stands
              key={route.join("/")}
              rows={rows}
              projects={projects}
              create={createProject}
              route={route}
            />
          ) : page === "stacks" || (page === "order" && service) ? (
            <>
              <a href={"#console/catalog" + suffix}>
                <ArrowLeft size={17} />
                {t("К каталогу", "Back to catalog")}
              </a>
              <h2>
                {page === "stacks"
                  ? t("Конструктор инфраструктуры", "Infrastructure builder")
                  : service.name}
              </h2>
              <Order
                key={page + route[1] + suffix}
                projectInfo={active}
                projects={projects}
                rows={rows}
                index={page === "stacks" ? -1 : Number(route[1])}
                submit={(items, name) => {
                  const current = projects.find((p) => p.name === name);
                  if (
                    !items.length ||
                    items.some(
                      (r) =>
                        r.project !== name ||
                        r.env !== (current?.env ?? items[0].env),
                    )
                  )
                    return;
                  if (
                    current
                      ? persist([...items, ...rows])
                      : createProject({ name, env: items[0].env }, items)
                  )
                    reveal(items[0]);
                }}
              />
            </>
          ) : (
            <>
              <div className="title">
                <h2>{tabs.find((t) => t[0] === page)?.[1] ?? tabs[0][1]}</h2>
                {selected && (
                  <strong>
                    {active && standLabel(active.env)} / {selected}
                  </strong>
                )}
                {page !== "catalog" && (
                  <a className="btn small" href="#console/catalog">
                    <Plus size={18} /> {t("Создать ресурс", "Create resource")}
                  </a>
                )}
              </div>
              {(!page || page === "finance") && (
                <nav className="resourceTabs">
                  <a href="#console/" aria-current={!page ? "page" : undefined}>
                    <Folder size={16} />
                    {t("Мои ресурсы", "My resources")}
                  </a>
                  <a
                    href="#console/finance"
                    aria-current={page === "finance" ? "page" : undefined}
                  >
                    <Wallet size={16} />
                    {t("Финансы", "Finances")}
                  </a>
                </nav>
              )}
              {page === "finance" ? (
                <Finance rows={rows} />
              ) : page === "catalog" ? (
                <div className="catalog">
                  {services.map(
                    ({ name, icon: Icon, color, description }, i) => (
                      <a key={name} href={"#console/order/" + i + suffix}>
                        <span className={color}>
                          <Icon />
                        </span>
                        <div>
                          <strong>{name}</strong>
                          <p>{description}</p>
                        </div>
                        <Plus />
                      </a>
                    ),
                  )}
                </div>
              ) : (
                <>
                  <div className="projectTools">
                    <span>
                      <CalendarDays size={16} />{" "}
                      {t("По дате изменения", "By last update")}
                    </span>
                    <details
                      className="projectSort"
                      onBlur={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget))
                          e.currentTarget.open = false;
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          e.currentTarget.open = false;
                          e.currentTarget.querySelector("summary")?.focus();
                        }
                      }}
                    >
                      <summary
                        title={t(
                          "Сортировка по дате изменения",
                          "Sort by last update",
                        )}
                      >
                        {directions.get(direction)}
                        <ChevronDown size={17} />
                      </summary>
                      <div>
                        {Array.from(directions).map(([v, label]) => (
                          <button
                            key={v}
                            aria-pressed={v === direction}
                            onClick={(e) => {
                              const box = e.currentTarget.closest("details")!;
                              box.open = false;
                              box.querySelector("summary")?.focus();
                              setDirection(v);
                              more(25);
                            }}
                          >
                            {label}
                            {direction === v && <Check size={16} />}
                          </button>
                        ))}
                      </div>
                    </details>
                  </div>
                  <div className="rows">
                    {groups.slice(0, limit).map(({ id, members, changed }) => {
                      const expanded = unfold.includes(id);
                      const Icon = expanded ? FolderOpen : Folder;
                      return (
                        <div key={id} className="orderGroup">
                          <div className="projectBar">
                            <button
                              className="folderHead"
                              aria-expanded={expanded}
                              onClick={() =>
                                setUnfold(
                                  expanded
                                    ? unfold.filter((v) => v !== id)
                                    : [...unfold, id],
                                )
                              }
                            >
                              <Icon />
                              <span>
                                <strong>
                                  {id} · {standLabel(members[0].env)}
                                </strong>
                                <small>
                                  {changed ? (
                                    <time
                                      dateTime={new Date(changed).toISOString()}
                                    >
                                      {t("Изменён", "Updated")} ·{" "}
                                      {dateFormat.format(changed)}
                                    </time>
                                  ) : (
                                    t(
                                      "Дата изменения неизвестна",
                                      "Update date unknown",
                                    )
                                  )}
                                </small>
                              </span>
                              <b>{members.length}</b>
                              <ChevronDown size={18} />
                            </button>
                            <a
                              href={
                                "#console/catalog/" + encodeURIComponent(id)
                              }
                              aria-label={
                                t("Добавить ресурс в ", "Add resource to ") + id
                              }
                            >
                              <Plus size={17} />
                              {t("Ресурс", "Resource")}
                            </a>
                          </div>
                          {expanded &&
                            folders(members, true).map(([batch, items]) => {
                              const order = items[0].order;
                              const content = items.map((r) => {
                                const stage = phase(r, now);
                                const stopped = failed(r, now);
                                const { icon: Icon, color } = services.find(
                                  (s) => s.name === r.service,
                                )!;
                                return (
                                  <div key={r.id} id={"resource-" + r.id}>
                                    <button
                                      className="row"
                                      aria-expanded={open === r.id}
                                      onClick={() =>
                                        expand(open === r.id ? "" : r.id)
                                      }
                                    >
                                      <span className={color}>
                                        <Icon />
                                      </span>
                                      <div>
                                        <strong>{r.name}</strong>
                                        <p>{r.service}</p>
                                      </div>
                                      <div>
                                        {r.provider}
                                        <p>{standLabel(r.env)}</p>
                                      </div>
                                      <b
                                        className={
                                          stopped
                                            ? "failed"
                                            : r.drift
                                              ? "amber"
                                              : stage === stages.length
                                                ? "green"
                                                : "blue"
                                        }
                                      >
                                        {stopped
                                          ? t("Ошибка SSH", "SSH failed")
                                          : r.drift
                                            ? t("Расхождение", "Drift")
                                            : stage === stages.length
                                              ? t("Активен", "Active")
                                              : (r.startsAt ?? 0) > now
                                                ? t(
                                                    "Ждёт кластер",
                                                    "Waiting for cluster",
                                                  )
                                                : steps(r)[stage]}
                                      </b>
                                      <ChevronDown size={18} />
                                    </button>
                                    {open === r.id && (
                                      <div className="info">
                                        <strong>
                                          {summary(
                                            r,
                                            services.findIndex(
                                              (v) => v.name === r.service,
                                            ),
                                          )}{" "}
                                        </strong>
                                        {r.drift && (
                                          <p>
                                            {t("Запрошено", "Requested")}{" "}
                                            {r.cpu} vCPU,{" "}
                                            {t("фактически", "actual")}{" "}
                                            {r.cpu + 2} vCPU.
                                          </p>
                                        )}
                                        <p>
                                          {r.created
                                            ? new Date(
                                                r.created,
                                              ).toLocaleString(
                                                en ? "en-US" : "ru-RU",
                                              )
                                            : null}
                                        </p>
                                        {ready(r, now) && (
                                          <Manage
                                            rows={rows}
                                            r={r}
                                            patch={(changes) =>
                                              persist(
                                                rows.map((item) =>
                                                  item.id === r.id
                                                    ? {
                                                        ...item,
                                                        ...changes,
                                                        updatedAt: Date.now(),
                                                      }
                                                    : item,
                                                ),
                                              )
                                            }
                                          />
                                        )}
                                        <Pipeline
                                          resource={r}
                                          now={now}
                                          retry={() => {
                                            const next = rows.map((item) =>
                                              item.id === r.id
                                                ? {
                                                    ...item,
                                                    retriedAt: Date.now(),
                                                  }
                                                : item,
                                            );
                                            persist(next);
                                          }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              });
                              return order ? (
                                <details
                                  className="batch"
                                  key={batch}
                                  open={items.some((r) => r.id === open)}
                                >
                                  <summary>
                                    {order.name} ·{" "}
                                    {order.template || t("Заказ", "Order")} (
                                    {items.length})
                                  </summary>
                                  {content}
                                </details>
                              ) : (
                                content
                              );
                            })}
                        </div>
                      );
                    })}
                    {groups.length > limit && (
                      <button
                        className="moreFolders"
                        onClick={() => more(limit + 25)}
                      >
                        {t("Показать ещё", "Show more")} ·{" "}
                        {groups.length - limit}
                      </button>
                    )}
                    {!groups.length && (
                      <p className="info">
                        {t("Ресурсы не найдены", "No resources found")}
                      </p>
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}
