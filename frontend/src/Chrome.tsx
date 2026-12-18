import { identity, scoped, signOut, manage, server } from "./auth";
import { Profile } from "./Profile";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Layers,
  Menu,
  X,
  Sun,
  Moon,
  Settings,
  User,
  Palette,
  ShieldCheck,
  FileText,
  Boxes,
  BookOpen,
  CircleHelp,
  Cloud,
  ArrowUpRight,
  House,
  Send,
  MessageCircle,
} from "lucide-react";
import { providers, services } from "./model";
import { load, apply, t, type Prefs } from "./preferences";
const repo = "https://github.com/AlexxxeyKuleshov/ssi-platform";
const links = [
  ["platform", t("Платформа", "Platform"), Cloud],
  ["catalog", t("Сервисы", "Services"), Boxes],
  ["guide", t("Как это работает", "How it works"), BookOpen],
  ["faq", "FAQ", CircleHelp],
] as const;
const account = [
  ["profile", t("Профиль", "Profile"), User],
  ["settings", t("Настройки", "Settings"), Settings],
  ["personal", t("Персонализация", "Appearance"), Palette],
] as const;
const privacy = t("Политика конфиденциальности", "Privacy policy"),
  offer = t("Оферта", "Public offer");
const support = t("Чат поддержки", "Support chat");
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="panel">
        <div className="title">
          <h3>{title}</h3>
          <button aria-label={t("Закрыть", "Close")} onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Brand() {
  return (
    <a className="brand" href="#home" aria-label="SSI Platform">
      <Layers size={32} strokeWidth={2.6} />
      <span>SSI Platform</span>
    </a>
  );
}
export function Header({ inside = false }: { inside?: boolean }) {
  const [p, set] = useState(load),
    [popup, show] = useState(""),
    [panel, open] = useState("");
  const root = useRef<HTMLElement>(null);
  function change(diff: Partial<Prefs>) {
    const next = { ...p, ...diff };
    const { lang, dark, accent, motion, ...profile } = next;
    localStorage.setItem(
      "ssi.interface",
      JSON.stringify({ lang, dark, accent, motion }),
    );
    if (identity)
      localStorage.setItem(scoped("ssi.preferences"), JSON.stringify(profile));
    set(next);
    apply(next);
    if (diff.lang) location.reload();
  }
  useEffect(() => {
    const hide = () => show("");
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) hide();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") hide();
    };
    window.addEventListener("hashchange", hide);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("hashchange", hide);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  const toggle = (s: string) => show(popup === s ? "" : s);
  const avatar = (
    <span className="avatar">
      {p.avatar ? (
        <img alt="" src={p.avatar} />
      ) : (
        Array.from(p.name.trim())[0]?.toUpperCase() || "S"
      )}
    </span>
  );
  const theme = t("Переключить тему", "Switch theme");
  return (
    <>
      <div id="home" />
      <header ref={root} className="dock">
        <div className="bar wrap">
          <Brand />
          {!inside ? (
            <nav className={popup === "menu" ? "open" : ""}>
              {links.map(([id, text, Icon]) => (
                <a
                  href={"#" + id}
                  key={id}
                  title={text}
                  aria-label={text}
                  onClick={() => show("")}
                >
                  <Icon size={19} />
                  <span>{text}</span>
                </a>
              ))}
            </nav>
          ) : (
            <span className="demo">{t("Демо-режим", "Demo mode")}</span>
          )}
          <div className="tools">
            {inside && (
              <a
                className="back"
                href="#home"
                aria-label={t("На главную", "Home")}
              >
                <House size={19} />
                <span>{t("На главную", "Home")}</span>
              </a>
            )}
            <button
              title={theme}
              aria-label={theme}
              onClick={() => change({ dark: !p.dark })}
            >
              {p.dark ? <Sun /> : <Moon />}
            </button>
            {!identity ? (
              <a className="loginLink" href="#console">
                {t("Войти", "Sign in")}
              </a>
            ) : (
              <button
                aria-label={account[0][1]}
                aria-expanded={popup === "profile"}
                onClick={() => toggle("profile")}
              >
                {avatar}
              </button>
            )}
            {!inside && (
              <button
                className="hamb"
                aria-label={t("Меню", "Menu")}
                onClick={() => toggle("menu")}
              >
                {popup === "menu" ? <X /> : <Menu />}
              </button>
            )}
            {popup === "profile" && (
              <div className="popover">
                <div>
                  {avatar}
                  <div>
                    <strong>{p.name}</strong>
                    <p>
                      {[p.emoji, p.status].filter(Boolean).join(" ") ||
                        p.specialty ||
                        p.email}
                    </p>
                  </div>
                </div>
                {account.map(([id, label, Icon]) => (
                  <button
                    key={id}
                    onClick={() => {
                      show("");
                      open(id);
                    }}
                  >
                    <Icon size={18} />
                    {label}
                  </button>
                ))}
                {server && (
                  <button onClick={() => manage()}>
                    <ShieldCheck size={18} />
                    {t("Пароль и 2FA", "Password and 2FA")}
                  </button>
                )}
                <button onClick={() => signOut()}>
                  <ArrowUpRight size={18} />
                  {t("Выйти", "Sign out")}
                </button>
                <hr />
                <a href="./privacy.html">
                  <ShieldCheck size={18} />
                  {privacy}
                </a>
                <a href="./offer.html">
                  <FileText size={18} />
                  {offer}
                </a>
              </div>
            )}
          </div>
        </div>
      </header>
      {panel && (
        <Modal
          title={account.find((a) => a[0] === panel)![1]}
          close={() => open("")}
        >
          {panel === "profile" ? (
            <Profile prefs={p} change={change} />
          ) : panel === "settings" ? (
            <>
              <label>
                {t("Облако для новых заявок", "Default cloud")}
                <select
                  value={p.provider}
                  onChange={(e) => change({ provider: e.target.value })}
                >
                  {providers.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label>
                {t("Окружение по умолчанию", "Default environment")}
                <select
                  value={p.env}
                  onChange={(e) => change({ env: e.target.value })}
                >
                  {["dev", "test", "prod"].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <>
              <label>
                {t("Язык интерфейса", "Interface language")}
                <select
                  value={p.lang}
                  onChange={(e) => change({ lang: e.target.value })}
                >
                  <option value="ru">Русский</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label>
                {t("Тема", "Theme")}
                <select
                  value={p.dark ? "dark" : "light"}
                  onChange={(e) => change({ dark: e.target.value === "dark" })}
                >
                  <option value="light">{t("Светлая", "Light")}</option>
                  <option value="dark">{t("Тёмная", "Dark")}</option>
                </select>
              </label>
              <label>
                {t("Акцентный цвет", "Accent colour")}
                <select
                  value={p.accent}
                  onChange={(e) => change({ accent: e.target.value })}
                >
                  <option value="blue">{t("Синий", "Blue")}</option>
                  <option value="purple">{t("Фиолетовый", "Purple")}</option>
                  <option value="green">{t("Изумрудный", "Emerald")}</option>
                </select>
              </label>
              <label className="motion">
                <input
                  type="checkbox"
                  checked={p.motion}
                  onChange={() => change({ motion: !p.motion })}
                />
                {t("Анимации интерфейса", "Interface animations")}
              </label>
            </>
          )}
          <p>
            {t(
              "Изменения сохраняются в этом браузере.",
              "Changes are saved in this browser.",
            )}
          </p>
        </Modal>
      )}
    </>
  );
}
export function Ribbon() {
  return (
    <div className="ribbon">
      <div>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} aria-hidden={i !== 0}>
            {services.map(({ icon: Icon, name, tag }) => (
              <b key={tag}>
                <Icon />
                {tag === "VM" ? "VM" : name}
              </b>
            ))}
            {providers.map((name) => (
              <b key={name}>
                <Cloud />
                {name}
              </b>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
function Chat() {
  const [history, update] = useState<string[]>([]);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [history]);
  return (
    <>
      <p>
        {t(
          "Локальный помощник по демо. Сообщения не отправляются оператору.",
          "Local demo assistant. No messages are sent to an operator.",
        )}
      </p>
      <div role="log" ref={log}>
        {history.map((line, i) => (
          <p key={i}>{line}</p>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem(
            "question",
          ) as HTMLInputElement;
          const q = input.value.trim();
          if (!q) return;
          const answer = /созд|заказ|заяв|запуск|create|order|deploy/i.test(q)
            ? t(
                "В консоли нажмите «Создать ресурс», выберите шаблон и заполните форму.",
                "Click Create resource in the console, choose a template and fill out the form.",
              )
            : /дрейф|расхожд|drift/i.test(q)
              ? t(
                  "Откройте «Обзор» и раскройте строку analytics-store.",
                  "Open Overview and expand analytics-store.",
                )
              : /тем[ау]|theme/i.test(q)
                ? t(
                    "Нажмите на луну или солнце вверху страницы.",
                    "Click the moon or sun in the top bar.",
                  )
                : t(
                    "Я могу подсказать про создание заявки, тему и расхождения. Другие вопросы можно задать через GitHub Issues.",
                    "Ask about orders, themes or drift. For other questions use GitHub Issues.",
                  );
          update([...history, q, answer]);
          input.value = "";
        }}
      >
        <input
          name="question"
          maxLength={500}
          placeholder={t("Как создать заявку?", "How do I create an order?")}
          required
        />
        <button aria-label={t("Отправить", "Send")}>
          <Send />
        </button>
      </form>
      <a href={repo + "/issues"}>
        GitHub Issues <ArrowUpRight size={16} />
      </a>
    </>
  );
}
export function Footer() {
  const [chat, set] = useState(false);
  return (
    <footer>
      <div className="word" aria-hidden="true">
        SSI
      </div>
      <div className="wrap">
        <div>
          <strong>{t("Платформа", "Platform")}</strong>
          <a href="#console">{t("Консоль", "Console")}</a>
          <a href="#catalog">{t("Сервисы", "Services")}</a>
          <a href="#faq">FAQ</a>
        </div>
        <div>
          <strong>{t("Проект", "Project")}</strong>
          <a href="https://github.com/SSI-Platform">
            {t("О нас", "About us")} · SSI-Platform
          </a>
          <a href={repo}>
            GitHub <ArrowUpRight size={15} />
          </a>
        </div>
        <div>
          <strong>{t("Документы", "Documents")}</strong>
          <a href="./privacy.html">{privacy}</a>
          <a href="./offer.html">{offer}</a>
        </div>
        <div>
          <strong>{t("Техподдержка", "Support")}</strong>
          <a href={repo + "/issues"}>GitHub Issues</a>
          <button onClick={() => set(true)}>
            <MessageCircle size={16} />
            {support}
          </button>
        </div>
        <div className="copyright">
          © 2026 SSI Platform<a href="#home">{t("Наверх", "Back to top")} ↑</a>
        </div>
      </div>
      {chat && (
        <Modal title={support} close={() => set(false)}>
          <Chat />
        </Modal>
      )}
    </footer>
  );
}
