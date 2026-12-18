document.addEventListener("DOMContentLoaded", () => {
  const title = document.querySelector("#kc-header-wrapper");
  if (title) title.textContent = "SSI Platform";
  const ribbon = document.createElement("div");
  ribbon.className = "ssi-ribbon";
  ribbon.setAttribute("aria-hidden", "true");
  ribbon.textContent = "SSI  ".repeat(18);
  document.body.prepend(ribbon, ribbon.cloneNode(true));
  if (!document.querySelector("#totp, #kc-totp-settings, #otp") ||
      !["http://127.0.0.1:18080", "http://127.0.0.1:18081"].includes(location.origin)) return;
  const box = document.createElement("div");
  box.className = "ssi-sandbox";
  const link = document.createElement("a");
  link.href = "http://localhost:4321/?sandbox=1#console";
  link.textContent = "Пропустить 2FA на тестовом стенде →";
  box.append(link, "Отдельный стенд. Войдите заново по паролю.");
  document.querySelector(".card-pf").prepend(box);
});
