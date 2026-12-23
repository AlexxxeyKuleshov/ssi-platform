import type Keycloak from "keycloak-js";

export const accounts = [
  {
    id: "developer",
    name: "Алексей",
    role: "Developer",
    names: ["orders-db", "analytics-store", "media-storage", "logs-dev"],
  },
  {
    id: "devops",
    name: "Мария",
    role: "DevOps",
    names: ["staging-db", "audit-events", "backup-bucket"],
  },
  {
    id: "admin",
    name: "Илья",
    role: "Administrator",
    names: ["billing-db", "security-events"],
  },
];
export const server = import.meta.env.PUBLIC_KEYCLOAK_URL?.replace(/\/$/, "");
export const social = (import.meta.env.PUBLIC_IDPS || "").split(",");
const realm = "ssi";
const callback = () => location.origin + "/";
let kc: Keycloak | undefined;
let scope = "";
export let identity:
  { name: string; email: string; seed?: (typeof accounts)[number] } | undefined;
export let authError = false;
export function scoped(key: string) {
  return scope ? key + "." + scope : key;
}
export function returning() {
  return Boolean(
    sessionStorage.getItem("ssi.session") ||
    new URLSearchParams(location.search).has("state"),
  );
}
function demoAccount(id: string | null) {
  const seed = accounts.find((a) => a.id === id);
  if (seed) return seed;
  if (id?.startsWith("local-") && localStorage.getItem("ssi.demo." + id))
    return { id, name: id.slice(6), role: "Local", names: [] as string[] };
}
export async function register(name: string) {
  if (server) {
    if (!kc || authError) throw Error();
    sessionStorage.setItem("ssi.return", location.hash);
    return kc.register({ redirectUri: callback() });
  }
  const id = "local-" + name.toLowerCase();
  if (demoAccount(id) || demoAccount(name.toLowerCase())) return false;
  localStorage.setItem("ssi.demo." + id, "1");
  sessionStorage.setItem("ssi.session", id);
  location.reload();
}
export async function initialize() {
  if (!server) {
    const seed = demoAccount(sessionStorage.getItem("ssi.session"));
    if (seed) {
      scope = "demo." + seed.id;
      identity = {
        name: seed.name,
        email: seed.id.startsWith("local-") ? "" : seed.id + "@ssi.example",
        seed,
      };
    }
    return;
  }
  try {
    const { default: Keycloak } = await import("keycloak-js");
    const client = new Keycloak({ url: server, realm, clientId: "ssi-web" });
    kc = client;
    client.onTokenExpired = () =>
      void client.updateToken(30).catch(() => {
        sessionStorage.removeItem("ssi.session");
        history.replaceState(null, "", callback());
        location.reload();
      });
    const sandbox =
      server === "http://127.0.0.1:18082" &&
      location.origin === "http://localhost:4321" &&
      location.search === "?sandbox=1";
    if (sandbox) {
      sessionStorage.removeItem("ssi.session");
      history.replaceState(null, "", "/#console");
    }
    const resume = sessionStorage.getItem("ssi.session") === "oidc";
    if (resume && location.hash.startsWith("#console"))
      sessionStorage.setItem("ssi.return", location.hash);
    const active = await client.init({
      pkceMethod: "S256",
      responseMode: "query",
      checkLoginIframe: false,
      redirectUri: callback(),
      ...(resume ? { onLoad: "check-sso" as const } : {}),
    });
    if (sandbox && !active) return signIn().then(() => undefined);
    if (active && client.subject) {
      const claims = client.idTokenParsed!;
      scope =
        "oidc." +
        encodeURIComponent(client.tokenParsed!.iss!) +
        "." +
        client.subject;
      const seed = accounts.find(
        (a) =>
          a.id === claims.preferred_username &&
          claims.email === a.id + "@ssi.example",
      );
      identity = {
        name: claims.name || claims.preferred_username || "SSI",
        email: claims.email || "",
        seed,
      };
      sessionStorage.setItem("ssi.session", "oidc");
    } else sessionStorage.removeItem("ssi.session");
  } catch {
    sessionStorage.removeItem("ssi.session");
    authError = true;
    if (location.search)
      history.replaceState(null, "", callback() + "#console");
  }
  const next = sessionStorage.getItem("ssi.return");
  sessionStorage.removeItem("ssi.return");
  if (next && /^#console(?:\/(catalog|order\/\d+))?$/.test(next))
    history.replaceState(null, "", callback() + next);
}
export async function signIn(provider?: string, loginHint?: string) {
  if (server && kc && !authError) {
    sessionStorage.setItem("ssi.return", location.hash);
    await kc.login({ idpHint: provider, loginHint, redirectUri: callback() });
  } else if (!server && loginHint) {
    const id = loginHint.toLowerCase();
    const account =
      accounts.find((a) => a.id === id) ?? demoAccount("local-" + id);
    if (!account) return false;
    sessionStorage.setItem("ssi.session", account.id);
    location.reload();
  }
}
export async function signOut() {
  sessionStorage.removeItem("ssi.session");
  if (kc?.authenticated) await kc.logout({ redirectUri: callback() });
  else {
    history.replaceState(null, "", callback());
    location.reload();
  }
}
export function manage() {
  return kc?.accountManagement();
}
