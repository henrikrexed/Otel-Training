# Beyond the Honeymoon: OTel in Practice

Welcome to the Perform hands-on training. The Vegas Casino application you are
running today ships with deliberately broken observability. This is **one
single training guide** — a continuous module arc M0–M10 with two 15-minute
breaks — that takes the casino from broken traces to a production-grade
OpenTelemetry pipeline: SDK first, collector second, fleet management last.
Every fix lands in Dynatrace, and every fix is produced by the `opencode` AI
agent, not hand-written.

## The honeymoon problem

Every OpenTelemetry rollout follows the same curve. The honeymoon: a quickstart
gets traces flowing, dashboards light up, everyone is happy. Then reality
arrives — a service drops off the trace, a metric dimension explodes into
millions of series, an email address shows up in a log — and nobody knows which
config surface fixes it, because the config was never really *owned*. It was
copied.

Today you take ownership. The casino has real defects, planted on purpose. You
diagnose them in Dynatrace, fix them in configuration — never in application
code — and verify each fix in the tenant. And you do not hand-write the fixes:
the `opencode` AI agent produces them, you review the diff, land it (Git host
PR for app manifests, `kubectl apply` for the collector), and verify with DQL —
the **Problem → Opencode → Review → Apply → Verify** loop, introduced in
[M0](setup.md) and used by every module.

## What you will build

The **Perform 3h cut** is a facilitator-paced run through the modules that matter
most in 180 minutes — fix the pipeline, control the cost, govern the quality —
with two 15-minute breaks. The twist: one code change you make before Break 1
rebuilds your *own* service image while you are away, and you verify it live in
Dynatrace when you return. The agenda below is the running order; slide blocks are
instructor-led, every **M**-row is hands-on.

!!! tip "Perform cut vs. full lab"
    This is the **3-hour Perform cut**. The complete self-paced lab — the full
    M0–M10 arc plus the [extra exercises catalog](advanced/catalog.md) — stays in
    the left-hand navigation and is yours to keep as take-home. Sections skipped
    for time are marked **take-home** inside each module.

| Time | Block | What happens |
|---|---|---|
| 0:00–0:07 | Slides — the honeymoon problem & the fix loop | Why cost and quality decide observability's future; the **Problem → Opencode → Review → Apply → Verify** loop |
| 0:07–0:22 | [M0 — Environment setup](setup.md) | Codespace + kind cluster health check, Dynatrace connected, `opencode` dry run, casino deployed |
| 0:22–0:37 | [M1](module-1.md) · [M2](module-2.md) — Fix propagation, instrument, ship a span | Fix W3C propagation (live); declarative SDK config (demo); **"Ship a span" capstone** — commit a new span so Gitea rebuilds your image during the break |
| 0:37–0:45 | Slides — semantic conventions (M3 in brief) | Why conventions matter; business metrics in one slide. Full lab (take-home): [M3 — Business metrics](advanced/step-2-business-metrics.md) |
| 0:45–1:05 | [M4 — Semantic conventions with Weaver](advanced/step-3-weaver-pipeline.md) | Versioned `casino.*` registry; watch CI go red on a rename or a high-cardinality dimension |
| 1:05–1:20 | **☕ Break 1 — 15 minutes** | Your "ship a span" image builds in the background |
| 1:20–1:30 | Slides — the collector as control point (M5) | **Reveal:** verify in Dynatrace the span you shipped before the break. Full lab: [M5 — The collector as control point](module-3.md) |
| 1:30–1:45 | [M6 — Taming high-cardinality metrics](module-3.md) | Find the unbounded dimension; fix at the SDK, backstop at the collector |
| 1:45–2:00 | [M7 — Scrubbing PII from logs](module-3.md) | Redact one layer live at the collector; the leak-scan DQL returns zero |
| 2:00–2:15 | **☕ Break 2 — 15 minutes** | |
| 2:15–2:25 | Slides — cost, sampling, fleet & collector health | Cost allocation, sampling strategy, fleet management. Full labs (take-home): [M10 — Operating at scale](module-5.md) · [B7 — Collector pipeline health](advanced/catalog-b7-collector-health.md) |
| 2:25–2:30 | [M8 — Cost-center stamping](advanced/catalog-b2-cost-center.md) | Stamp `dt.cost.costcenter` at the gateway (guided) |
| 2:30–2:50 | [M9 — Sampling strategy](module-4.md) | Tail-sample smart — errors, slow traces and jackpots kept (spanmetrics is take-home) |
| 2:50–3:00 | [M10 — OpAMP/BindPlane + wrap-up](advanced/bindplane-opamp.md) | Change the collector fleet centrally via BindPlane (presenter demo); readiness checklist |

Want more depth on any topic? The optional
[extra exercises (catalog)](advanced/catalog.md) — themes A (traces), B
(collector), C (Dynatrace automation), D (capstone) — hang off the same arc,
cross-linked from the modules above.

## The environment

Everything runs in **your GitHub Codespace** — nothing is installed on your
laptop but a browser:

```mermaid
flowchart LR
  k6["k6 load-gen"] -->|HTTP| fe["frontend"]
  fe -->|gRPC| games["slots / roulette / dice / blackjack"]
  fe -->|HTTP| scoring["scoring (Java)"]
  fe -->|gRPC| dash["dashboard"]
  dash -->|HTTP| scoring
  games --> redis[("redis")]
  scoring --> pg[("postgresql")]
  fe -. "OTLP/gRPC" .-> gw
  games -. "OTLP/gRPC" .-> gw
  scoring -. "OTLP/gRPC" .-> gw
  dash -. "OTLP/gRPC" .-> gw
  gw["otel-gateway-collector.observability:4317<br/>k8sattributes → cumulative_to_delta<br/>(exporter batching)"] --> dt[("Dynatrace tenant")]
```

- **kind cluster** in your Codespace, one per attendee
- **Vegas Casino** — Node.js, Python, Go and Java microservices (namespace `casino`)
- **OTel collectors** — a DaemonSet for node logs and a gateway collector that
  enriches and exports to Dynatrace (namespace `observability`)
- **Dynatrace** — shared tenant; your cluster is identified by your unique
  `K8S_CLUSTER_NAME`
- **GitOps** — your **GitLab fork** of the casino project (the in-cluster
  **Gitea** is the documented offline fallback) and Argo CD sync the `casino`
  namespace. You fix defects by editing a manifest and committing — the same
  loop you would use in production

## How to use this guide

- **Command blocks** are meant to be pasted into the Codespace terminal —
  including the `opencode run "..."` prompts, which name the goal, the target
  file, and the skill the agent should use.
- **Dynatrace check** sections tell you exactly what to look for in the tenant.
  A fix that does not show up in Dynatrace did not happen.
- Each module ends with a **Definition of done**. A helper will check you off
  before you move on.
- Solutions for each defect hunt are collapsed — try the hunt first, then
  click to reveal.
- If the agent's diff is wrong, **steer it back with a one-line correction**
  instead of hand-editing — every module has an "if the agent gets it wrong"
  note.

**Start here:** open [M0 — Environment Setup](setup.md).
