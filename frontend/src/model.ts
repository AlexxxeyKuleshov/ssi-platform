import { splitProjects } from "./projects";
import { identity, scoped } from "./auth";
import { t } from "./preferences";
import {
  Database,
  Layers3,
  HardDrive,
  Search,
  Server,
  Network,
  Boxes,
  Cpu,
  Activity,
  GitBranch,
} from "lucide-react";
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
  {
    name: "Kubernetes",
    tag: "K8s",
    description: t("Кластер с рабочими узлами", "Cluster with worker nodes"),
    icon: Network,
    color: "blue",
  },
  {
    name: "Namespace",
    tag: "NS",
    description: t("Пространство имён в кластере", "Namespace in a cluster"),
    icon: Boxes,
    color: "green",
  },
  {
    name: "Redis",
    tag: "Cache",
    description: t("Кеш и хранение сессий", "Cache and session storage"),
    icon: Cpu,
    color: "amber",
  },
  {
    name: "Prometheus + Grafana",
    tag: "Metrics",
    description: t(
      "Метрики и дашборды кластера",
      "Cluster metrics and dashboards",
    ),
    icon: Activity,
    color: "pink",
  },
  {
    name: "Argo CD",
    tag: "GitOps",
    description: t("Синхронизация кластера с Git", "Sync cluster with Git"),
    icon: GitBranch,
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
  updatedAt?: number;
  startsAt?: number;
  drift: boolean;
  settings?: Record<string, string>;
  project: string;
  explicitProject?: boolean;
  order?: { id: string; name: string; template: string };
  cluster?: string;
  workers?: number;
  retention?: number;
  backup?: string;
  history?: string[];
  failSSH?: boolean;
  retriedAt?: number;
};
const key = scoped("ssi.resources");
function seedRows(): Resource[] {
  return (identity?.seed?.names || []).map((name, i) => ({
    id: identity?.seed?.id === "developer" ? "demo-" + i : "seed-" + i,
    name,
    project: "my-project",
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
      return splitProjects(
        restoreOrders(data).map((r) => ({
          ...r,
          project:
            r.project?.trim() && (r.explicitProject || r.project !== "default")
              ? r.project.trim()
              : r.order?.name || "my-project",
        })),
      );
  } catch {}
  return splitProjects(seedRows());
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
    Math.max(
      0,
      Math.floor((now - (r.retriedAt ?? r.startsAt ?? r.created)) / 1800),
    ) + (r.retriedAt ? 2 : 0),
  );
export const failed = (r: Resource, now: number) =>
  !r.retriedAt && (r.failSSH || r.id === "demo-3") && phase(r, now) >= 3;

export const ready = (r: Resource, now: number) =>
  !failed(r, now) && phase(r, now) === stages.length;
export function steps(r: Resource) {
  if (r.service === "MinIO")
    return [
      stages[0],
      t("Бакет", "Bucket"),
      "S3 API",
      t("Квота", "Quota"),
      stages[4],
    ];
  if (r.workers)
    return [
      stages[0],
      t("Узлы", "Nodes"),
      "Control plane",
      t("Сеть", "Network"),
      stages[4],
    ];
  if (r.cluster)
    return [
      stages[0],
      "Kubernetes API",
      t("Доступ", "Access"),
      r.service === "Namespace" ? "ResourceQuota" : "Helm",
      stages[4],
    ];
  return stages;
}

function restoreOrders(rows: Resource[]) {
  const batches = new Map<number, Resource[]>();
  for (const r of rows) {
    if (!r.created || r.order || !r.id.startsWith(r.created + "-")) continue;
    const batch = batches.get(r.created) ?? [];
    batch.push(r);
    batches.set(r.created, batch);
  }
  for (const [stamp, batch] of batches) {
    if (batch.length < 2) continue;
    const name = batch[0].name.split("-").slice(0, -1).join("-");
    if (
      name &&
      batch.every(
        (r) =>
          r.name ===
            name +
              "-" +
              services.find((s) => s.name === r.service)?.tag.toLowerCase() &&
          r.project === batch[0].project,
      )
    ) {
      for (const r of batch)
        r.order = { id: String(stamp), name, template: "" };
    }
  }
  return rows;
}
export const projectName = (r: Resource) => r.project;
export function folders(rows: Resource[], byOrder = false) {
  const groups = new Map<string, Resource[]>();
  for (const r of rows) {
    const id = byOrder ? (r.order?.id ?? "") : r.project;
    const group = groups.get(id) ?? [];
    group.push(r);
    groups.set(id, group);
  }
  return Array.from(groups.entries());
}
