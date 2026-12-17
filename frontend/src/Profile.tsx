import { useState } from "react";
import { ChevronDown, KeyRound } from "lucide-react";
import { t, type Prefs } from "./preferences";

const fields = [
  ["name", t("Ваше имя", "Your name")],
  ["email", t("Электронная почта", "Email")],
  ["organization", t("Организация", "Organization")],
  ["specialty", t("Специальность", "Specialty")],
  ["status", t("Статус", "Status")],
] as const;

// Simulate a password change within this tab only. Never persist credentials.
let demoPassword = "demo-ssi";
export function Profile({
  prefs,
  change,
}: {
  prefs: Prefs;
  change: (diff: Partial<Prefs>) => void;
}) {
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <>
      <form
        className="profileForm"
        onChange={() => setSaved(false)}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          change(
            Object.fromEntries(
              fields.map(([field]) => [field, String(data.get(field)).trim()]),
            ),
          );
          setSaved(true);
        }}
      >
        {fields.map(([field, label]) => (
          <label key={field}>
            {label}
            <input
              type={field === "email" ? "email" : "text"}
              name={field}
              required={field === "name"}
              pattern={field === "name" ? ".*\\S.*" : undefined}
              defaultValue={prefs[field]}
              maxLength={field === "email" ? 120 : 64}
            />
          </label>
        ))}
        <button className="btn small">
          {saved
            ? t("Сохранено", "Saved")
            : t("Сохранить профиль", "Save profile")}
        </button>
      </form>
      <details className="password">
        <summary>
          <KeyRound size={17} />
          {t("Изменить пароль", "Change password")}
          <ChevronDown size={18} />
        </summary>
        <p>
          {t(
            "Учебный режим. Начальный пароль — demo-ssi. Используйте вымышленные данные. Пароль сбросится после перезагрузки.",
            "Demo only. Initial password is demo-ssi. Use fictional data. Reloading resets the password.",
          )}
        </p>
        <form
          className="profileForm"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = new FormData(form);
            const next = String(data.get("next"));
            if (data.get("current") !== demoPassword)
              return setMessage(
                t("Неверный текущий пароль", "Wrong current password"),
              );
            if (next !== data.get("repeat"))
              return setMessage(
                t("Пароли не совпадают", "Passwords do not match"),
              );
            if (next === demoPassword)
              return setMessage(
                t("Введите другой пароль", "Choose a different password"),
              );
            demoPassword = next;
            form.reset();
            setMessage(
              t(
                "Демопароль изменён до перезагрузки",
                "Demo password changed until reload",
              ),
            );
          }}
        >
          <label>
            {t("Текущий пароль", "Current password")}
            <input type="password" name="current" required />
          </label>
          <label>
            {t("Новый пароль (от 8 символов)", "New password (8+ characters)")}
            <input type="password" name="next" required minLength={8} />
          </label>
          <label>
            {t("Повторите пароль", "Repeat password")}
            <input type="password" name="repeat" required minLength={8} />
          </label>
          <button className="btn small">
            {t("Обновить демопароль", "Update demo password")}
          </button>
          <p role="status">{message}</p>
        </form>
      </details>
    </>
  );
}
