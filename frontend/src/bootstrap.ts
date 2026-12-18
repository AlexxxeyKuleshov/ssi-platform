import { initialize, returning } from "./auth";
import { apply, load } from "./preferences";

const prefs = load();
apply(prefs);
// The pre-rendered Russian landing page supports navigation and FAQ without JS.
// Start React for a saved profile, console route or interactive controls.
const root = document.getElementById("root")!;
let pending = -1;
let starting = false;

async function start() {
  if (starting) return;
  starting = true;
  try {
    await initialize();
    const { mount } = await import("./main");
    mount(root, () => {
      root.removeEventListener("click", handleClick, true);
      window.removeEventListener("hashchange", route);
      if (pending >= 0) root.querySelectorAll("button")[pending]?.click();
    });
  } catch (error) {
    starting = false;
    throw error;
  }
}

function handleClick(event: MouseEvent) {
  const button =
    event.target instanceof Element && event.target.closest("button");
  if (!button) return;
  event.stopPropagation();
  pending = Array.from(root.querySelectorAll("button")).indexOf(button);
  void start();
}
function route() {
  if (location.hash.startsWith("#console")) {
    pending = -1;
    void start();
  }
}
root.addEventListener("click", handleClick, true);
window.addEventListener("hashchange", route);
if (
  returning() ||
  prefs.lang === "en" ||
  prefs.dark ||
  prefs.name !== "Алексей"
)
  void start();
else route();
