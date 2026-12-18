import { useState } from "react";
import { Layers, ArrowRight } from "lucide-react";
import { accounts, authError, register, server, signIn, social } from "./auth";
import { t } from "./preferences";
import { Sky } from "./Sky";

export function Login() {
  const [name, setName] = useState("");
  const [signup, setSignup] = useState(false);
  const [error, setError] = useState("");
  const failure = t(
    "Сервис входа недоступен. Обновите страницу.",
    "Sign-in unavailable. Reload the page.",
  );
  async function submit(create = false, hint = name.trim(), provider?: string) {
    setError("");
    try {
      const result = create
        ? await register(hint)
        : await signIn(provider, hint || undefined);
      if (result === false)
        setError(
          create
            ? t("Логин занят. Выберите другой.", "Username taken.")
            : t(
                "Профиль не найден. Зарегистрируйтесь ниже.",
                "Profile not found. Sign up below.",
              ),
        );
    } catch {
      setError(failure);
    }
  }
  return (
    <main className="loginPage">
      <div aria-hidden="true" className="ssiRibbon">
        {[0, 1].map((n) => (
          <div key={n}>
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i}>SSI</span>
            ))}
          </div>
        ))}
      </div>
      <Sky login />
      <div className="loginStack">
        <section className="loginCard">
          <a href="#home" className="brand">
            <Layers />
            SSI Platform
          </a>
          <h1>
            {signup
              ? t("Новый демопрофиль", "New demo profile")
              : t("Вход в консоль", "Sign in")}
          </h1>
          <p>
            {server
              ? t(
                  "Введите логин или почту. На следующем шаге введите пароль.",
                  "Enter your username or email. Enter your password on the next step.",
                )
              : t(
                  "Деморежим без пароля. Профили доступны всем пользователям этого браузера.",
                  "Passwordless demo. Profiles are shared with everyone using this browser.",
                )}
          </p>
          {server === "http://127.0.0.1:18082" && (
            <button
              type="button"
              className="sandboxLogin"
              onClick={() => submit(false, "")}
            >
              {t(
                "Войти без 2FA · Тестовый стенд",
                "Sign in without 2FA · Sandbox",
              )}
            </button>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(signup);
            }}
          >
            <label>
              {server
                ? t("Логин или почта", "Username or email")
                : t("Логин демопрофиля", "Demo username")}
              <input
                required
                autoComplete="username"
                maxLength={server ? 254 : 32}
                pattern={server ? ".*\\S.*" : "[a-zA-Zа-яА-ЯёЁ0-9_]{1,32}"}
                title={
                  server
                    ? undefined
                    : t(
                        "Буквы, цифры и подчёркивание",
                        "Letters, numbers and underscores",
                      )
                }
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                }}
              />
            </label>
            <button className="continue" disabled={authError}>
              {signup
                ? t("Создать профиль", "Create profile")
                : t("Продолжить", "Continue")}
            </button>
          </form>
          {(authError || error) && (
            <p role="alert">{authError ? failure : error}</p>
          )}
          {!signup && (
            <>
              <div className="loginOr">{t("или", "or")}</div>
              {["Google", "GitHub"].map((label) => {
                const id = label.toLowerCase();
                const off = !server || !social.includes(id);
                return (
                  <button
                    key={id}
                    disabled={off || authError}
                    onClick={() => submit(false, "", id)}
                  >
                    {id === "google" ? (
                      <b className="googleG">G</b>
                    ) : (
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M12 .7a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.2.8-.6v-2.2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.7.4-1.2.7-1.5-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.2-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.7 1.6.3 2.8.2 3.1.7.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.1v3.2c0 .4.2.7.8.6A11.5 11.5 0 0 0 12 .7" />
                      </svg>
                    )}
                    {t("Войти через", "Continue with")} {label}
                    {off && <small>{t("Не подключён", "Unavailable")}</small>}
                  </button>
                );
              })}
              {(!server || import.meta.env.PUBLIC_TEST_ACCOUNTS === "true") && (
                <details>
                  <summary>{t("Тестовые аккаунты", "Test accounts")}</summary>
                  {accounts.map((a) => (
                    <button
                      key={a.id}
                      disabled={authError}
                      onClick={() => submit(false, a.id)}
                    >
                      <span className="avatar">{a.name[0]}</span>
                      <span>
                        {a.name} · {a.role}
                        <small>{a.names.slice(0, 2).join(" · ")}</small>
                      </span>
                      <ArrowRight size={16} />
                    </button>
                  ))}
                </details>
              )}
            </>
          )}
        </section>
        <div className="loginJoin">
          {signup
            ? t("Уже есть профиль?", "Already registered?")
            : t("Нет аккаунта?", "No account?")}{" "}
          <button
            disabled={authError}
            onClick={() => {
              if (server) void submit(true);
              else {
                setSignup(!signup);
                setError("");
              }
            }}
          >
            {signup
              ? t("Войти", "Sign in")
              : t("Зарегистрироваться", "Sign up")}
          </button>
        </div>
        <nav>
          <a href="/privacy.html">{t("Конфиденциальность", "Privacy")}</a> ·{" "}
          <a href="/offer.html">{t("Оферта", "Terms")}</a>
        </nav>
      </div>
    </main>
  );
}
