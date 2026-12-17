# Slides — semantic conventions (M3 in one slide)

!!! abstract "Slides block · 0:37–0:45 · 8 min · instructor-led"
    Speaker notes for the block after M1·M2. The **"Ship a span" capstone** you
    just committed is now building in Gitea — the image rebuilds in the
    background across this block, M4 and Break 1, and you verify it live in
    Dynatrace when you return (see the next slides block).

## Slide 1 · Why semantic conventions

- **Semantic conventions** are OpenTelemetry's shared vocabulary: stable, agreed
  attribute names (`service.name`, `http.request.method`, `db.system`…) so every
  tool — including Dynatrace — understands your telemetry the same way.
- M1 fixed **W3C trace-context propagation** (the wire contract between
  services); M2 moved a service to **declarative config** (the config contract).
  Conventions are the **naming contract** on top.
- Why it matters: a renamed or ad-hoc attribute silently breaks dashboards and
  queries. Conventions + a schema tool (you meet **Weaver** next in M4) catch the
  break **at build time**, not in prod — CI goes red on a rename.

## Slide 2 · The collector as control point (one slide)

- The **collector sits between every workload and the backend**, so it is the one
  place to enforce policy — cardinality limits, PII scrubbing, routing, sampling —
  even when an individual SDK misbehaves.
- But the control point only sees what reaches it: **the cheapest fix is still at
  the source**, which is why every defect later gets fixed **twice** — at the
  SDK, then backstopped at the collector.
- You will *do* this hands-on in M6 (cardinality) and M7 (PII); here it is one
  slide of framing.

**Take-home:** the full **[M5 — The collector as control point](module-3.md)**
module (Concepts, Tour, and where the control point gets used next).

## Slide 3 · What ships while you are away

- Your **Ship a span** change is committed → **Gitea Actions builds the image** →
  **Argo CD deploys your own build**. It runs in the background through M4 and
  Break 1 — no one waits on it.
- When you come back you will **see the new span in Dynatrace**: *look what
  shipped while you were away.* That is the full code → CI → registry → GitOps
  deploy loop this environment gives you.
