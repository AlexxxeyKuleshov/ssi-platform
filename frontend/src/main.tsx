import { t, load, apply } from "./preferences";
import { Header, Footer, Ribbon } from "./Chrome";
import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Layers,
  ChevronDown,
  ArrowUpRight,
  Check,
  Plus,
  Cloud,
  Boxes,
  Activity,
} from "lucide-react";
import { Sky } from "./Sky";
import { Console } from "./Console";
import { services } from "./model";
import "@fontsource-variable/manrope";
import "./style.css";
import "./chrome.css";

function Start() {
  return (
    <a className="btn" href="#console">
      {t("Начать", "Get started")} <ArrowRight size={19} />
    </a>
  );
}
const steps = [
  [
    t("Выберите сервис", "Choose a service"),
    t(
      "Найдите в каталоге базу данных, хранилище или виртуальную машину. Откройте шаблон, чтобы задать параметры.",
      "Pick a database, storage or virtual machine in the catalog and open its template.",
    ),
  ],
  [
    t("Настройте ресурсы", "Configure resources"),
    t(
      "Укажите облако и окружение. Выберите количество ядер, объём памяти и размер диска.",
      "Select your cloud, environment, CPU cores, memory and disk size.",
    ),
  ],
  [
    t("Следите за запуском", "Track deployment"),
    t(
      "Откройте заявку в списке ресурсов. Консоль покажет, какие этапы уже завершены и что происходит сейчас.",
      "Open your request to see completed stages and current progress.",
    ),
  ],
];
function Landing() {
  const [step, select] = useState(0);

  return (
    <>
      <Header />

      <main>
        <section className="hero">
          <div className="intro">
            <h1>
              {t("Вся инфраструктура", "Your infrastructure")}
              <br />
              <em>{t("в одном окне", "in one place")}</em>
            </h1>
            <p>
              {t(
                "Разворачивайте базы данных, хранилища и виртуальные машины",
                "Deploy databases, storage and virtual machines",
              )}
              <br className="wide" />{" "}
              {t(
                "в разных облаках из единой консоли.",
                "across clouds from one console.",
              )}
            </p>
            <div className="actions">
              <Start />
              <a href="#guide" className="btn outline">
                {t("Как это работает", "How it works")}{" "}
                <ChevronDown size={18} />
              </a>
            </div>
          </div>
          <Sky />
        </section>
        <Ribbon />

        <section id="platform" className="wrap section">
          <small>{t("Платформа", "Platform")}</small>
          <h2>
            {t(
              "От заявки до готового сервиса",
              "From request to running service",
            )}
          </h2>
          <div className="cards">
            {(
              [
                [
                  Boxes,
                  t("Каталог шаблонов", "Service templates"),
                  t(
                    "Выберите готовую конфигурацию и измените параметры под свой проект.",
                    "Choose a configuration and adjust it to your project.",
                  ),
                ],
                [
                  Cloud,
                  t("Разные облака", "Multiple clouds"),
                  t(
                    "Управляйте ресурсами нескольких провайдеров и фильтруйте их по окружению.",
                    "Manage resources across providers and filter them by environment.",
                  ),
                ],
                [
                  Activity,
                  t("Контроль состояния", "State monitoring"),
                  t(
                    "Сверяйте заданные параметры с фактическими и находите расхождения.",
                    "Compare desired and observed settings to spot drift.",
                  ),
                ],
              ] as const
            ).map(([Icon, title, desc]) => (
              <article key={title}>
                <Icon size={34} />
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </section>
        <section id="catalog" className="tint">
          <div className="wrap section">
            <small>{t("Каталог", "Catalog")}</small>
            <h2>{t("Что можно развернуть?", "What can you deploy?")}</h2>
            <div className="catalog">
              {services.map(({ name, description, icon: Icon, color }, i) => (
                <a key={name} href={"#console/order/" + i}>
                  <span className={color}>
                    <Icon />
                  </span>
                  <div>
                    <strong>{name}</strong>
                    <p>{description}</p>
                  </div>
                  <ArrowUpRight />
                </a>
              ))}
              <a className="all" href="#console/catalog">
                {t("Весь каталог", "All services")} <ArrowRight />
              </a>
            </div>
          </div>
        </section>
        <section className="wrap section" id="guide">
          <small>{t("Как это работает", "How it works")}</small>
          <h2>{t("Три шага до запуска", "Three steps to launch")}</h2>
          <div className="guide">
            <div>
              {steps.map(([title, desc], i) => (
                <button
                  key={title}
                  aria-expanded={step === i}
                  onClick={() => select(i)}
                >
                  <b>0{i + 1}</b>
                  <div>
                    {title}
                    {step === i && <p>{desc}</p>}
                  </div>
                </button>
              ))}
            </div>
            <div className="preview">
              <article>
                <strong>
                  <Layers />{" "}
                  {
                    [
                      t("Каталог сервисов", "Service catalog"),
                      "orders-db",
                      t("Ход развёртывания", "Deployment progress"),
                    ][step]
                  }
                </strong>
                {[
                  services.slice(0, 3).map((s) => s.name),
                  [
                    "Yandex Cloud · dev",
                    t("4 vCPU · 8 ГБ RAM", "4 vCPU · 8 GB RAM"),
                    t("40 ГБ SSD", "40 GB SSD"),
                  ],
                  [
                    t("Заявка принята", "Request accepted"),
                    t("ВМ создана", "VM created"),
                    t("PostgreSQL готов", "PostgreSQL ready"),
                  ],
                ][step].map((s, i) => (
                  <div key={s}>
                    {s}
                    {step === 0 && i !== 0 ? <Plus /> : <Check />}
                  </div>
                ))}
              </article>
            </div>
          </div>
        </section>
        <section className="wrap section" id="faq">
          <h2>{t("Частые вопросы", "Frequently asked questions")}</h2>
          {[
            [
              t(
                "Создаёт ли демо реальные ресурсы?",
                "Does the demo create real resources?",
              ),
              t(
                "Нет. Консоль имитирует этапы развёртывания без подключения к облакам. Заказы не тарифицируются.",
                "No. The console simulates deployment without cloud connections or charges.",
              ),
            ],
            [
              t("Где хранятся мои заявки?", "Where are requests stored?"),
              t(
                "В локальном хранилище этого браузера. После очистки данных сайта останутся только демонстрационные примеры.",
                "In this browser. Clearing site data restores the demo examples.",
              ),
            ],
            [
              t("Как посмотреть расхождения?", "How can I inspect drift?"),
              t(
                "В консоли выберите «Обзор» и раскройте analytics-store. В карточке показано, как фактическое число ядер отличается от заказанного.",
                "Open Overview and expand analytics-store to compare actual and requested CPU counts.",
              ),
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
        <section className="end">
          <h2>{t("Попробуйте SSI Platform", "Try SSI Platform")}</h2>
          <Start />
        </section>
      </main>
      <Footer />
    </>
  );
}
function App() {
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
    go();
    window.addEventListener("hashchange", go);
    return () => window.removeEventListener("hashchange", go);
  }, []);
  return hash.startsWith("#console") ? (
    <Console route={hash.split("/").slice(1)} />
  ) : (
    <Landing />
  );
}
apply(load());
createRoot(document.getElementById("root")!).render(<App />);
