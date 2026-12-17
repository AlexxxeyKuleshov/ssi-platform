import { Pipeline } from "./Pipeline";
import { t, load, en } from "./preferences";
import { Header } from "./Chrome";
import { useEffect, useState } from "react";
import {
  Boxes,
  Plus,
  ChevronDown,
  LayoutDashboard,
  ArrowLeft,
} from "lucide-react";

import {
  services,
  providers,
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
] as const;
const envs = ["dev", "test", "prod"];
export function Console({ route }: { route: string[] }) {
  const [rows, update] = useState(readRows),
    [now, tick] = useState(Date.now);
  const [query, search] = useState(""),
    [env, filter] = useState(""),
    [open, expand] = useState(""),
    [error, warn] = useState("");
  const page = ["order", "catalog"].includes(route[0]) ? route[0] : "";
  const service = services[Number(route[1])];
  const visible = rows.filter(
    (r) =>
      (!env || env === r.env) &&
      [r.name, r.service, r.provider]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    search("");
    filter("");
    warn("");
  }, [page, service]);
  return (
    <div className="console">
      <Header inside />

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
          {page === "order" && service ? (
            <>
              <a href="#console/catalog">
                <ArrowLeft size={17} /> {t("К каталогу", "Back to catalog")}
              </a>
              <h2>{service.name}</h2>
              <form
                key={service.name}
                onSubmit={(e) => {
                  e.preventDefault();
                  const data = new FormData(e.currentTarget);
                  const name = String(data.get("name")).trim();
                  if (rows.some((r) => r.name === name))
                    return warn(t("Это имя уже занято", "This name is taken"));
                  const created = Date.now();
                  const row: Resource = {
                    name,
                    id: String(created),
                    created,
                    service: service.name,
                    provider: String(data.get("provider")),
                    env: String(data.get("env")),
                    cpu: Number(data.get("cpu")),
                    ram: Number(data.get("ram")),
                    disk: Number(data.get("disk")),
                    drift: false,
                    failSSH: data.has("failSSH"),
                  };
                  const next = [row, ...rows];
                  try {
                    localStorage.setItem(key, JSON.stringify(next));
                  } catch {
                    return warn(
                      t(
                        "Не удалось сохранить заявку. Проверьте разрешения браузера.",
                        "Cannot save the request. Check browser permissions.",
                      ),
                    );
                  }
                  update(next);
                  expand(row.id);
                  location.hash = "console";
                }}
              >
                <label>
                  {t("Имя ресурса", "Resource name")}
                  <input
                    name="name"
                    required
                    pattern="[a-z][a-z0-9\-]{1,39}"
                    title={t(
                      "От 2 до 40 символов, начните со строчной латинской буквы. Допускаются цифры и дефис.",
                      "Use 2 to 40 lowercase letters, digits or hyphens, beginning with a letter.",
                    )}
                    placeholder="project-db"
                  />
                </label>
                {(
                  [
                    ["provider", t("Провайдер", "Provider"), providers],
                    ["env", t("Окружение", "Environment"), envs],
                    ["cpu", t("Ядра vCPU", "vCPU cores"), [2, 4, 8, 16]],
                    ["ram", t("Память, ГБ", "Memory, GB"), [4, 8, 16, 32]],
                    ["disk", t("Диск, ГБ", "Disk, GB"), [40, 80, 160, 320]],
                  ] as const
                ).map(([id, label, options]) => (
                  <label key={id}>
                    {label}
                    <select
                      name={id}
                      defaultValue={
                        id === "provider"
                          ? load().provider
                          : id === "env"
                            ? load().env
                            : undefined
                      }
                    >
                      {options.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  </label>
                ))}

                <p>
                  {t(
                    "Заявка хранится в браузере. Облачные ресурсы не создаются.",
                    "Requests are saved locally. No cloud resources are created.",
                  )}
                </p>
                {error && <p role="alert">{error}</p>}
                <label className="motion simulate">
                  <input type="checkbox" name="failSSH" />
                  {t("Смоделировать ошибку SSH", "Simulate SSH failure")}
                </label>
                <button className="btn">
                  {t("Создать заявку", "Submit request")}
                </button>
              </form>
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
                    {visible.map((r) => {
                      const stage = phase(r, now);
                      const stopped = failed(r, now);
                      const { icon: Icon, color } = services.find(
                        (s) => s.name === r.service,
                      )!;
                      return (
                        <div key={r.id}>
                          <button
                            className="row"
                            aria-expanded={open === r.id}
                            onClick={() => expand(open === r.id ? "" : r.id)}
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
                                    : stages[stage]}
                            </b>
                            <ChevronDown size={18} />
                          </button>
                          {open === r.id && (
                            <div className="info">
                              <strong>
                                {r.cpu} vCPU · {r.ram} {t("ГБ", "GB")} RAM ·{" "}
                                {r.disk} {t("ГБ", "GB")} SSD
                              </strong>
                              {r.drift && (
                                <p>
                                  {t("Запрошено", "Requested")} {r.cpu} vCPU,{" "}
                                  {t("фактически", "actual")} {r.cpu + 2} vCPU.
                                </p>
                              )}
                              <p>
                                {r.created
                                  ? new Date(r.created).toLocaleString(
                                      en ? "en-US" : "ru-RU",
                                    )
                                  : t("Пример заявки", "Sample request")}
                              </p>
                              <Pipeline
                                resource={r}
                                now={now}
                                retry={() => {
                                  const next = rows.map((item) =>
                                    item.id === r.id
                                      ? { ...item, retriedAt: Date.now() }
                                      : item,
                                  );
                                  localStorage.setItem(
                                    key,
                                    JSON.stringify(next),
                                  );
                                  update(next);
                                }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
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
