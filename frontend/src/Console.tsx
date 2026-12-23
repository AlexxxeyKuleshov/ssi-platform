import { summary } from "./options";
import { Sky } from "./Sky";
import { folderId, folders, projectName } from "./model";
import { Folder, FolderOpen } from "lucide-react";
import { Order, Manage, Quota, environments } from "./Workspace";
import { Pipeline } from "./Pipeline";
import { t, en } from "./preferences";
import { Header } from "./Chrome";
import { useEffect, useState } from "react";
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
  ["", t("Обзор", "Overview"), LayoutDashboard],
  ["catalog", t("Каталог сервисов", "Service catalog"), Boxes],
  ["stacks", t("Стенды", "Stacks"), Layers],
] as const;

export function Console({ route }: { route: string[] }) {
  const [rows, update] = useState(readRows),
    [now, tick] = useState(Date.now);
  const [query, search] = useState(""),
    [env, filter] = useState(""),
    [open, expand] = useState(""),
    [error, warn] = useState("");
  const [unfold, setUnfold] = useState<string[]>([]);
  const [limit, more] = useState(25);
  function reveal(r: Resource) {
    setUnfold([folderId(r)]);
    expand(r.id);
    more(
      Math.max(25, folders(rows).findIndex(([id]) => id === folderId(r)) + 1),
    );
    location.hash = "console";
  }
  const envs = environments(rows);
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
  const page = ["order", "catalog", "stacks"].includes(route[0])
    ? route[0]
    : "";
  const service = services[Number(route[1])];
  const visible = rows.filter(
    (r) =>
      (!env || env === r.env) &&
      [
        r.name,
        r.service,
        r.provider,
        projectName(r),
        r.order?.name,
        r.order?.template,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const groups = folders(visible);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    search("");
    filter("");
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
              className={page === id ? "active" : ""}
              href={"#console/" + id}
            >
              <Icon size={19} />
              {text}
            </a>
          ))}
        </aside>
        <section>
          {error && <p role="alert">{error}</p>}
          {page === "stacks" || (page === "order" && service) ? (
            <>
              <a href="#console/catalog">
                <ArrowLeft size={17} />
                {t("К каталогу", "Back to catalog")}
              </a>
              <h2>
                {page === "stacks"
                  ? t("Новый стенд", "New stack")
                  : service.name}
              </h2>
              <Order
                key={page + route[1]}
                rows={rows}
                index={page === "stacks" ? -1 : Number(route[1])}
                submit={(items) => {
                  if (persist([...items, ...rows])) {
                    reveal(items[0]);
                  }
                }}
              />
            </>
          ) : (
            <>
              <div className="title">
                <h2>{tabs.find((t) => t[0] === page)?.[1]}</h2>
                {page !== "catalog" && (
                  <a className="btn small" href="#console/catalog">
                    <Plus size={18} /> {t("Создать ресурс", "Create resource")}
                  </a>
                )}
              </div>
              {page === "catalog" ? (
                <div className="catalog">
                  <a href="#console/stacks">
                    <span className="blue">
                      <Layers />
                    </span>
                    <div>
                      <strong>{t("Стенд из шаблона", "Stack template")}</strong>
                      <p>Backend · GitOps · Data</p>
                    </div>
                    <Plus />
                  </a>
                  {services.map(
                    ({ name, icon: Icon, color, description }, i) => (
                      <a key={name} href={"#console/order/" + i}>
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
                  {!page && (
                    <>
                      <div className="stats">
                        {[
                          t("Всего ресурсов", "Total resources"),
                          t("В работе", "Running"),
                          t("Ошибки", "Failed"),
                        ].map((t, i) => (
                          <article key={t}>
                            {t}
                            <strong>
                              {
                                [
                                  rows.length,
                                  rows.filter(
                                    (r) =>
                                      !failed(r, now) &&
                                      phase(r, now) < stages.length,
                                  ).length,
                                  rows.filter((r) => failed(r, now)).length,
                                ][i]
                              }
                            </strong>
                          </article>
                        ))}
                      </div>
                      <Quota rows={rows} />
                      <h3>{t("Мои ресурсы", "My resources")}</h3>
                    </>
                  )}
                  <div className="filters">
                    <input
                      aria-label={t("Поиск", "Search")}
                      placeholder={t("Поиск по ресурсам", "Search resources")}
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                    <select
                      aria-label={t("Окружение", "Environment")}
                      value={env}
                      onChange={(e) => filter(e.target.value)}
                    >
                      <option value="">
                        {t("Все окружения", "All environments")}
                      </option>
                      {envs.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </div>
                  <div className="rows">
                    {groups.slice(0, limit).map(([id, members]) => {
                      const first = members[0],
                        order = first.order;
                      const expanded = unfold.includes(id);
                      const Icon = expanded ? FolderOpen : Folder;
                      return (
                        <div key={id} className="orderGroup">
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
                                {order?.name || projectName(first)}
                              </strong>
                              <small>
                                {order
                                  ? [
                                      order.template,
                                      projectName(first) !== order.name
                                        ? projectName(first)
                                        : "",
                                      first.env,
                                      new Date(
                                        first.created,
                                      ).toLocaleDateString(),
                                    ]
                                      .filter(Boolean)
                                      .join(" · ")
                                  : t(
                                      "Отдельные ресурсы",
                                      "Individual resources",
                                    )}
                              </small>
                            </span>
                            <b>{members.length}</b>
                            <ChevronDown size={18} />
                          </button>
                          {expanded &&
                            members.map((r) => {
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
                                      <p>{r.env}</p>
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
                                          {t("Запрошено", "Requested")} {r.cpu}{" "}
                                          vCPU, {t("фактически", "actual")}{" "}
                                          {r.cpu + 2} vCPU.
                                        </p>
                                      )}
                                      <p>
                                        {r.created
                                          ? new Date(r.created).toLocaleString(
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
                                                  ? { ...item, ...changes }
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
                    {!visible.length && (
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
