import { identity, scoped } from "./auth";
import { t } from "./preferences";
import { Database, Layers3, HardDrive, Search, Server } from "lucide-react";
const services = [
  {
    name: "PostgreSQL",
    tag: "SQL",
    description: t("Реляционная база данных", "Relational database"),
    icon: Database,
    color: "blue",
  },
  {
    name: "MongoDB",
    tag: "NoSQL",
    description: t("Документная база данных", "Document database"),
    icon: Layers3,
    color: "green",
  },
  {
    name: "MinIO",
    tag: "S3",
    description: t("Объектное хранилище", "Object storage"),
    icon: HardDrive,
    color: "pink",
  },
  {
    name: "ELK Stack",
    tag: "Logs",
    description: t("Сбор и анализ логов", "Log collection and analysis"),
    icon: Search,
    color: "amber",
  },
  {
    name: t("Виртуальная машина", "Virtual machine"),
    tag: "VM",
    description: t("Вычислительный ресурс", "Compute instance"),
    icon: Server,
    color: "blue",
  },
];
type Resource = {
  id: string;
  name: string;
  service: string;
  provider: string;
  cpu: number;
  ram: number;
  disk: number;
  env: string;
  created: number;
  drift: boolean;
  failSSH?: boolean;
  retriedAt?: number;
};
const key = scoped("ssi.resources");
function seedRows(): Resource[] {
  return (identity?.seed?.names || []).map((name, i) => ({
    id: identity?.seed?.id === "developer" ? "demo-" + i : "seed-" + i,
    name,
    service: services[i].name,
    provider: i % 2 ? "Cloud.ru" : "Yandex Cloud",
    cpu: [4, 8, 2, 4][i],
    ram: [8, 16, 4, 8][i],
    disk: 40,
    env: i === 3 ? "test" : "dev",
    created: 0,
    drift: i === 1,
  }));
}
function readRows(): Resource[] {
  try {
    const data = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(data))
      for (const r of data)
        if (["Виртуальная машина", "Virtual machine"].includes(r.service))
          r.service = services[4].name;
    if (
      Array.isArray(data) &&
      data.every(
        (r) =>
          typeof r?.id === "string" &&
          typeof r.name === "string" &&
          services.some((s) => s.name === r.service),
      )
    )
      return data;
  } catch {}
  return seedRows();
}

export { services, key, readRows };
export type { Resource };
export const providers = ["Yandex Cloud", "Cloud.ru", "T1", "zVirt"];
export const stages = [
  t("Приём заявки", "Request received"),
  t("Создание ВМ", "Creating VM"),
  t("Ожидание SSH", "Waiting for SSH"),
  t("Настройка сервиса", "Configuring service"),
  t("Проверка", "Verify"),
];
export const phase = (r: Resource, now: number) =>
  Math.min(
    stages.length,
    Math.max(0, Math.floor((now - (r.retriedAt ?? r.created)) / 1800)) +
      (r.retriedAt ? 2 : 0),
  );
export const failed = (r: Resource, now: number) =>
  !r.retriedAt && (r.failSSH || r.id === "demo-3") && phase(r, now) >= 3;
