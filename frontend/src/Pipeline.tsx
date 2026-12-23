import { useState } from "react";
import {
  CircleCheck,
  CircleX,
  Clock3,
  LoaderCircle,
  ChevronDown,
  RotateCcw,
  Terminal,
} from "lucide-react";
import { phase, steps, failed, type Resource } from "./model";
import { t } from "./preferences";

const jobs = ["validate", "provision", "connect", "configure", "verify"];
const states = {
  pass: [CircleCheck, t("Успешно", "Passed")],
  run: [LoaderCircle, t("В работе", "Running")],
  wait: [Clock3, t("Ожидание", "Pending")],
  fail: [CircleX, t("Ошибка", "Failed")],
} as const;

export function Pipeline({
  resource: r,
  now,
  retry,
}: {
  resource: Resource;
  now: number;
  retry: () => void;
}) {
  const broken = failed(r, now);
  const current = (r.startsAt ?? 0) > now ? -1 : broken ? 2 : phase(r, now);
  const [selected, select] = useState<number | null>(broken ? 2 : null);
  function state(i: number) {
    if (i < current) return "pass";
    if (i > current) return "wait";
    return broken ? "fail" : "run";
  }
  const messages = [
    [
      `Request: ${r.name} / ${r.env}`,
      `Check quota: ${r.cpu} vCPU, ${r.ram} GB RAM`,
      "Validation passed",
    ],
    [
      `Provider: ${r.provider}`,
      `OpenTofu: allocate ${r.disk} GB SSD`,
      "VM created",
    ],
    [
      `Connecting to ${r.name}:22`,
      "Waiting for SSH handshake",
      broken
        ? "ERROR: SSH connection timed out (exit 255)"
        : "SSH session established",
    ],
    [
      `Ansible: configure ${r.service}`,
      "Applying service settings",
      "PLAY RECAP: failed=0",
    ],
    [
      `Checking ${r.service} on ${r.name}`,
      "Health check",
      "OK: resource ready",
    ],
  ];
  if (!r.cpu) messages[0][1] = "Check service configuration";
  const stages = steps(r);
  if (r.service === "MinIO") {
    messages[1] = [r.provider, "Create bucket", r.name];
    messages[2] = ["S3 endpoint", "Check access", "Connected"];
    messages[3] = ["Set quota", r.disk + " GiB", "Bucket ready"];
  } else if (r.workers) {
    messages[1] = [r.provider, "1 control plane", r.workers + " workers"];
    messages[2] = ["Bootstrap API server", "Join workers", "Nodes registered"];
    messages[3] = ["Configure CNI", "Check CoreDNS", "Network ready"];
  } else if (r.cluster) {
    messages[1] = ["Cluster: " + r.cluster, "Connect to API", "Connected"];
    messages[2] = ["Check namespace permissions", "RBAC", "Allowed"];
    messages[3] =
      r.service === "Namespace"
        ? ["Create " + r.name, "Set CPU and memory quota", "Quota applied"]
        : ["Install " + r.service, "Wait for pods", "Ready"];
  }
  const previous = t("Предыдущая попытка", "Previous attempt");
  return (
    <div className="pipeline">
      <div className="runTitle">
        <strong>{t("Этапы развёртывания", "Deployment pipeline")}</strong>
        {broken && (
          <button
            onClick={() => {
              retry();
              select(2);
            }}
          >
            <RotateCcw size={15} />
            {t("Повторить с SSH", "Retry from SSH")}
          </button>
        )}
      </div>
      <div className="jobs">
        {stages.map((label, i) => {
          const status = state(i);
          const [Icon, title] = states[status];
          return (
            <button
              key={jobs[i]}
              className={"job " + status}
              aria-expanded={selected === i}
              onClick={() => select(selected === i ? null : i)}
            >
              <strong>{label}</strong>
              <span>
                <Icon size={17} />
                {title}
                <ChevronDown size={14} />
              </span>
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <div className="terminal">
          <div>
            <Terminal size={16} /> {jobs[selected]} · {t("Журнал", "Log")}
          </div>
          {selected === 2 && r.retriedAt && (
            <code className="bad">
              {previous} · ERROR: SSH connection timed out (exit 255)
            </code>
          )}
          {state(selected) === "wait" ? (
            <code>
              {t("Этап ещё не запускался", "Stage has not started yet")}
            </code>
          ) : (
            messages[selected]
              .slice(0, state(selected) === "run" ? 2 : 3)
              .map((line, i) => (
                <code key={i} className={line.startsWith("ERROR") ? "bad" : ""}>
                  <time>
                    +
                    {(
                      (selected - (r.retriedAt && selected >= 2 ? 2 : 0)) *
                        1.8 +
                      i * 0.8
                    ).toFixed(1)}
                    s
                  </time>
                  {line}
                </code>
              ))
          )}
        </div>
      )}
    </div>
  );
}
