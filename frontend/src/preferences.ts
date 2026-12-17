export const defaults = {
  dark: false,
  accent: "blue",
  motion: true,
  lang: "ru",
  name: "Алексей",
  organization: "",
  specialty: "",
  email: "",
  status: "",
  env: "dev",
  provider: "Yandex Cloud",
};
export type Prefs = typeof defaults;
export function load(): Prefs {
  if (typeof window === "undefined") return defaults;
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.getItem("ssi.preferences") || "{}"),
    };
  } catch {
    return defaults;
  }
}
export function apply(p: Prefs) {
  const root = document.documentElement;
  root.dataset.theme = p.dark ? "dark" : "light";
  root.dataset.accent = p.accent;
  root.dataset.motion = p.motion ? "on" : "off";
  root.lang = p.lang;
  document.title =
    p.lang === "ru"
      ? "SSI Platform — мультиоблачная платформа самообслуживания"
      : "SSI Platform — Cloud infrastructure";
}
export const en = load().lang === "en";
export const t = (ru: string, english: string) => (en ? english : ru);
