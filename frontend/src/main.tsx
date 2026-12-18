import { identity } from "./auth";
import { Login } from "./Login";
import { createRoot, hydrateRoot } from "react-dom/client";
import { lazy, Suspense, useState, useEffect } from "react";
import { Landing } from "./Landing";
import { load, en } from "./preferences";
const Console = lazy(() =>
  import("./Console").then((m) => ({ default: m.Console })),
);
function App({ ready }: { ready: () => void }) {
  const [hash, set] = useState(location.hash);
  useEffect(() => {
    const go = () => {
      set(location.hash);
      requestAnimationFrame(() => {
        const target = document.getElementById(location.hash.slice(1));
        if (target) target.scrollIntoView();
        else scrollTo(0, 0);
      });
    };
    ready();
    if (location.hash.startsWith("#console")) go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, [ready]);
  if (hash.startsWith("#console") && !identity) return <Login />;
  return hash.startsWith("#console") ? (
    <Suspense fallback={<p role="status">{en ? "Loading…" : "Загрузка…"}</p>}>
      <Console route={hash.split("/").slice(1)} />
    </Suspense>
  ) : (
    <Landing />
  );
}

export function mount(root: HTMLElement, ready: () => void) {
  const prefs = load();
  // Static HTML uses the default Russian profile. Render saved profiles separately.
  if (
    identity ||
    en ||
    prefs.name !== "Алексей" ||
    prefs.dark ||
    location.hash.startsWith("#console")
  ) {
    createRoot(root).render(<App ready={ready} />);
  } else {
    hydrateRoot(root, <App ready={ready} />);
  }
}
