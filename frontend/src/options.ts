import { t } from "./preferences";
import type { Resource } from "./model";
type Field = [string, string, (string | number)[]];
const cpu: Field = ["cpu", "vCPU", [2, 4, 8, 16]];
const ram: Field = ["ram", "RAM · GiB", [4, 8, 16, 32]];
const disk: Field = ["disk", "SSD · GiB", [40, 80, 160, 320]];
const version = t("Версия", "Version");
const days = t("Хранение, дней", "Retention, days");
const backup: Field = [
  "backupDays",
  t("Хранение копий, дней", "Backup retention, days"),
  [0, 7, 14, 30],
];
export const options: Field[][] = [
  [
    ["version", version, [17, 16, 15]],
    ["encoding", t("Кодировка", "Encoding"), ["UTF8", "LATIN1"]],
    cpu,
    ram,
    disk,
    backup,
  ],
  [
    ["version", version, ["8.0", "7.0"]],
    ["mode", t("Режим", "Mode"), ["Standalone", "Replica Set × 3"]],
    cpu,
    ram,
    disk,
    backup,
  ],
  [
    ["disk", t("Квота бакета, GiB", "Bucket quota, GiB"), [10, 50, 100, 500]],
    ["versioning", t("Версионирование", "Versioning"), ["Enabled", "Disabled"]],
    [
      "expiry",
      t("Удаление объектов", "Expiration"),
      [t("Никогда", "Never"), "30 d", "90 d", "365 d"],
    ],
  ],
  [
    ["days", days, [7, 14, 30, 90]],
    [
      "disk",
      t("Хранилище логов, GiB", "Log storage, GiB"),
      [50, 100, 250, 500],
    ],
    ["shards", t("Шарды на индекс", "Shards per index"), [1, 3, 5]],
  ],
  [
    [
      "os",
      t("Образ ОС", "OS image"),
      ["Ubuntu 24.04", "Debian 12", "Rocky Linux 9"],
    ],
    cpu,
    ram,
    disk,
  ],
  [
    [
      "workers",
      t("Рабочие узлы (+1 управляющий)", "Workers (+1 control plane)"),
      [1, 2, 3, 4, 5, 6, 7, 8],
    ],
    cpu,
    ram,
    disk,
  ],
  [
    ["cpu", t("Лимит vCPU", "vCPU limit"), [1, 2, 4, 8]],
    ["ram", t("Лимит памяти, GiB", "Memory limit, GiB"), [2, 4, 8, 16]],
    ["pods", t("Лимит подов", "Pod limit"), [10, 25, 50, 100]],
  ],
  [
    ["ram", t("Объём кеша, GiB", "Cache size, GiB"), [1, 2, 4, 8, 16]],
    [
      "policy",
      t("Вытеснение ключей", "Eviction"),
      ["allkeys-lru", "volatile-lru", "noeviction"],
    ],
    [
      "persistence",
      t("Сохранение на диск", "Persistence"),
      ["RDB", "AOF", "Off"],
    ],
  ],
  [
    ["days", days, [7, 14, 30]],
    [
      "interval",
      t("Интервал сбора", "Scrape interval"),
      ["15 s", "30 s", "60 s"],
    ],
    [
      "dashboards",
      t("Дашборды", "Dashboards"),
      ["Nodes + Pods", "Nodes", "Pods"],
    ],
  ],
  [
    ["sync", t("Синхронизация", "Sync policy"), ["Manual", "Automatic"]],
    ["access", t("Доступ к интерфейсу", "UI access"), ["ClusterIP", "Ingress"]],
  ],
];
export function summary(r: Resource, i: number) {
  return options[i]
    .flatMap(([key, label]) => {
      const value =
        key === "cpu"
          ? r.cpu
          : key === "ram"
            ? r.ram
            : key === "disk"
              ? r.disk
              : key === "workers"
                ? r.workers
                : r.settings?.[key];
      return value ? [label + " · " + value] : [];
    })
    .join("   /   ");
}
