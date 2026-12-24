import { standLabel } from "./projects";
import { useState } from "react";
import { Calculator, Folder, ChevronDown } from "lucide-react";
import { services, folders, type Resource } from "./model";
import { options } from "./options";
import { en, t } from "./preferences";

type Settings = Record<string, string>;
const money = new Intl.NumberFormat(en ? "en-GB" : "ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 2,
});
const rub = (amount: number) => money.format(amount);

// Indicative monthly units, independent of provider billing.
export function monthly(i: number, config: Settings) {
  const cpu = Number(config.cpu || 0),
    ram = Number(config.ram || 0),
    disk = Number(config.disk || 0);
  const node = cpu * 600 + ram * 180 + disk * 9;
  switch (services[i]?.tag) {
    case "SQL":
    case "NoSQL":
      return (
        node * (config.mode === "Replica Set × 3" ? 3 : 1) +
        disk * Number(config.backupDays || 0) * 0.3
      );
    case "K8s":
      return node * (1 + Number(config.workers || 2));
    case "VM":
      return node;
    case "Logs":
      return 1200 + disk * 9;
    case "S3":
      return disk * 3;
    case "Cache":
      return ram * (config.persistence === "Off" ? 320 : 360);
    default:
      return 0;
  }
}
function resourceCost(r: Resource) {
  return monthly(
    services.findIndex((s) => s.name === r.service),
    {
      ...r.settings,
      cpu: String(r.cpu),
      ram: String(r.ram),
      disk: String(r.disk),
      workers: String(r.workers || 0),
    },
  );
}
export function useQuote() {
  const [values, set] = useState<Record<number, Settings>>({});
  function config(i: number): Settings {
    return Object.fromEntries(
      options[i].map(([key, , choices]) => [
        key,
        values[i]?.[key] ?? String(key === "workers" ? 2 : choices[0]),
      ]),
    );
  }
  function fields(i: number) {
    const current = config(i);
    return (
      <fieldset className="serviceOptions wide" key={i}>
        <legend>
          {services[i].name} {i === 5 && t("· параметры на узел", "· per node")}
        </legend>
        {options[i].map(([key, label, choices]) => (
          <label key={key}>
            {label}
            <select
              name={i + "-" + key}
              value={current[key]}
              onChange={(e) =>
                set({ ...values, [i]: { ...current, [key]: e.target.value } })
              }
            >
              {choices.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </fieldset>
    );
  }
  function quote(items: number[], days = 30) {
    const costs = items.map((i) => monthly(i, config(i)));
    const total = costs.reduce((a, b) => a + b, 0);
    return (
      <div className="wide costCard">
        <b>
          {t("Состав заказа", "Order summary")} · {items.length}
        </b>{" "}
        {items.map((i, n) => (
          <div className="costLine quoteItem" key={i}>
            <div>
              <span>
                {services[i].name}
                {i === 5 && " × " + (1 + Number(config(i).workers))}
                {config(i).mode === "Replica Set × 3" && " × 3"}
              </span>
              <small>
                {options[i]
                  .map(([key, label]) => label + " — " + config(i)[key])
                  .join(" · ")}
              </small>
            </div>
            <b>
              {costs[n]
                ? rub((costs[n] * days) / 30)
                : t("В составе кластера", "Included in cluster")}
            </b>
          </div>
        ))}
        <div className="costLine quoteTotal" aria-live="polite">
          <span>
            <Calculator size={18} />
            {t("Итого за", "Total for")} {days} {t("дн.", "days")}
          </span>
          <strong>≈ {rub((total * days) / 30)}</strong>
        </div>
        <small>
          {t(
            "Условные ставки для всех облаков. Для Local показана оценка аналогичной конфигурации в облаке. Трафик не учтён.",
            "Illustrative rates across providers. Local shows the cloud equivalent. Traffic excluded.",
          )}
        </small>
      </div>
    );
  }
  return { fields, quote };
}

export function Finance({ rows }: { rows: Resource[] }) {
  const [index, select] = useState(5),
    [days, period] = useState(30);
  const { fields, quote } = useQuote();
  const projects = folders(rows).map(([name, items]) => ({
    name,
    items,
    amount: items.reduce((sum, r) => sum + resourceCost(r), 0),
  }));
  return (
    <>
      <div className="financeList">
        {projects.map(({ name, items, amount }) => (
          <details key={name}>
            <summary>
              <Folder size={19} />
              <span>{name}</span>
              <b>≈ {rub(amount)}</b>
              <ChevronDown size={16} />
            </summary>
            {items.map((r) => (
              <div key={r.id} className="costLine">
                <div>
                  {r.name}
                  <small>
                    {r.service} · {r.provider} · {standLabel(r.env)}
                  </small>
                </div>
                <b>
                  {resourceCost(r)
                    ? rub(resourceCost(r))
                    : t("В составе кластера", "Included in cluster")}
                </b>
              </div>
            ))}
          </details>
        ))}
        {!projects.length && (
          <p>
            {t(
              "После первого заказа здесь появится стоимость проекта.",
              "Project costs appear after the first order.",
            )}
          </p>
        )}
      </div>
      <p className="financeHint">
        {t(
          "Оценка за 30 дней по условным ставкам. Включены все заявки и облачный эквивалент Local.",
          "30-day estimate using illustrative rates, including all requests and the cloud equivalent of Local.",
        )}
      </p>
      <details className="calculatorPanel">
        <summary>
          <Calculator size={18} />
          {t("Калькулятор стоимости", "Cost calculator")}
          <ChevronDown size={16} />
        </summary>
        <div className="order">
          <label>
            {t("Сервис", "Service")}
            <select
              value={index}
              onChange={(e) => select(Number(e.target.value))}
            >
              {services.map((s, i) => (
                <option key={s.tag} value={i}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t("Период, дней", "Duration, days")}
            <select
              value={days}
              onChange={(e) => period(Number(e.target.value))}
            >
              {[1, 7, 30, 90, 365].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          {fields(index)}
          {quote([index], days)}
          <details className="wide">
            <summary>
              {t("Как считается стоимость", "Calculation method")}
            </summary>
            <p>
              {t(
                "За 30 дней учитываются 600 ₽ за vCPU, 180 ₽ за GiB памяти и 9 ₽ за GiB SSD. Kubernetes включает управляющий узел и рабочие узлы. Для MongoDB с репликацией учитываются три узла. Копии БД добавляют 0,30 ₽ за GiB диска за каждый день хранения.",
                "30 days cost ₽600/vCPU, ₽180/GiB RAM and ₽9/GiB SSD. Kubernetes includes control plane and workers. MongoDB replica sets use three nodes. Backups add ₽0.30 per disk GiB per retention day.",
              )}
            </p>
            <p>
              {t(
                "MinIO — 3 ₽ за GiB квоты, ELK — 1 200 ₽ плюс SSD, Redis — 320 ₽ за GiB или 360 ₽ с сохранением на диск. Namespace, мониторинг и Argo CD используют оплаченные узлы. Для других периодов сумма меняется пропорционально.",
                "MinIO costs ₽3/GiB, ELK ₽1,200 plus SSD, Redis ₽320/GiB or ₽360 with persistence. Namespace, monitoring and Argo CD use existing cluster capacity. Other periods are prorated.",
              )}
            </p>
          </details>
        </div>
      </details>
    </>
  );
}
