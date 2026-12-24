import { scoped } from "./auth";
import type { Resource } from "./model";

export type Project = { name: string; env: string };
export const projectKey = scoped("ssi.projects");
export function readProjects(rows: Resource[]) {
  const names = new Map(rows.map((r) => [r.project, r.env]));
  try {
    for (const p of JSON.parse(localStorage.getItem(projectKey) || "[]"))
      if (
        typeof p?.name === "string" &&
        typeof p.env === "string" &&
        !names.has(p.name)
      )
        names.set(p.name, p.env);
  } catch {}
  return Array.from(names, ([name, env]) => ({ name, env }));
}
// Keep the first environment's name and allocate a stable name for each other environment.
export function splitProjects(rows: Resource[]) {
  const taken = new Set(rows.map((r) => r.project));
  const names = new Map<string, Map<string, string>>();
  return rows.map((r) => {
    const env = r.env?.trim() || "dev";
    const byEnv = names.get(r.project) ?? new Map<string, string>();
    if (!byEnv.has(env)) {
      let name = r.project;
      if (byEnv.size) {
        const base = name + "-" + env;
        name = base;
        for (let n = 2; taken.has(name); n++) name = base + "-" + n;
        taken.add(name);
      }
      byEnv.set(env, name);
      names.set(r.project, byEnv);
    }
    return { ...r, env, project: byEnv.get(env)! };
  });
}

export const defaults = new Map([
  ["test", "Test"],
  ["dev", "Dev"],
  ["prod", "Prod"],
]);
export const standLabel = (env: string) => defaults.get(env) ?? env;

export const standKey = scoped("ssi.stands");
export function readStands(): string[] {
  const data: unknown = JSON.parse(localStorage.getItem(standKey) ?? "[]");
  if (!Array.isArray(data) || !data.every((name) => typeof name === "string"))
    throw new Error("Invalid stand list");
  return data;
}
