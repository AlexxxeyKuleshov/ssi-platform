import { useState } from "react";
import { server } from "./auth";
import { ChevronDown, KeyRound } from "lucide-react";
import { t, type Prefs } from "./preferences";

const fields = [
  ["name", t("Ваше имя", "Your name")],
  ["email", t("Электронная почта", "Email")],
  ["organization", t("Организация", "Organization")],
  ["specialty", t("Специальность", "Specialty")],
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
  const [avatar, picture] = useState(prefs.avatar);
  const [emoji, pick] = useState(prefs.emoji);
  const [status, describe] = useState(prefs.status);
  const [problem, report] = useState("");
  const [busy, processing] = useState(false);
  async function upload(file: File) {
    processing(true);
    report("");
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5242880
      )
        throw Error();
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 192;
      const side = Math.min(bitmap.width, bitmap.height);
      canvas
        .getContext("2d")!
        .drawImage(
          bitmap,
          (bitmap.width - side) / 2,
          (bitmap.height - side) / 2,
          side,
          side,
          0,
          0,
          192,
          192,
        );
      bitmap.close();
      picture(canvas.toDataURL("image/webp", 0.85));
      setSaved(false);
    } catch {
      report(
        t(
          "Выберите JPG, PNG или WebP до 5 МБ.",
          "Choose a JPG, PNG or WebP up to 5 MB.",
        ),
      );
    } finally {
      processing(false);
    }
  }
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
          try {
            change({
              avatar,
              emoji,
              status: status.trim(),
              ...Object.fromEntries(
                fields.map(([field]) => [
                  field,
                  String(data.get(field)).trim(),
                ]),
              ),
            });
          } catch {
            report(t("Не удалось сохранить профиль", "Could not save profile"));
            return;
          }
          setSaved(true);
        }}
      >
        <div className="photo">
          <span className="avatar">
            {avatar ? <img src={avatar} alt="" /> : prefs.name[0]}
          </span>
          <label>
            {t("Сменить фото", "Change photo")}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={busy}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void upload(f);
                e.target.value = "";
              }}
            />
          </label>
          {avatar && (
            <button
              type="button"
              onClick={() => {
                picture("");
                setSaved(false);
              }}
            >
              {t("Убрать", "Remove")}
            </button>
          )}
        </div>
        <div className="mood">
          {["💻", "🚀", "🎧", "☕", "🌴", "🔥", "💤", "🟢", "🔴"].map(
            (icon) => (
              <button
                type="button"
                key={icon}
                aria-pressed={emoji === icon}
                onClick={() => {
                  pick(emoji === icon ? "" : icon);
                  setSaved(false);
                }}
              >
                {icon}
              </button>
            ),
          )}
        </div>
        <label>
          {t("Статус", "Status")} {emoji}
          <input
            name="status"
            list="statuses"
            maxLength={64}
            placeholder={t("Текст необязателен", "Text is optional")}
            value={status}
            onChange={(e) => describe(e.target.value)}
          />
        </label>
        <datalist id="statuses">
          {[
            t("На связи", "Available"),
            t("На встрече", "In a meeting"),
            t("Занят", "Busy"),
            t("В отпуске", "On vacation"),
          ].map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
        {problem && <p role="alert">{problem}</p>}
        {fields.map(([field, label]) => (
          <label key={field}>
            {label}
            <input
              type={field === "email" ? "email" : "text"}
              readOnly={Boolean(server) && field === "email"}
              name={field}
              required={field === "name"}
              pattern={field === "name" ? ".*\\S.*" : undefined}
              defaultValue={prefs[field]}
              maxLength={field === "email" ? 120 : 64}
            />
          </label>
        ))}
        <button disabled={busy} className="btn small">
          {saved
            ? t("Сохранено", "Saved")
            : t("Сохранить профиль", "Save profile")}
        </button>
      </form>
      {!server && (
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
              {t(
                "Новый пароль (от 8 символов)",
                "New password (8+ characters)",
              )}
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
      )}
    </>
  );
}
