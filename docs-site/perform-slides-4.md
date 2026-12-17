# Slides — cost, sampling, fleet management & collector health

!!! abstract "Slides block · 2:15–2:25 · 10 min · instructor-led · after Break 2"
    Speaker notes for the final slide block, framing M8 (cost), M9 (sampling),
    M10 (fleet/OpAMP) and the collector-health wrap. One slide per `##`.

## Slide 1 · The cost of observability

- Observability is not free: **ingest volume** and **cardinality** drive the
  bill.
- Every metric dimension is a decision; unbounded dimensions are rejected at
  design time or dropped at the control point (you did this in M6).
- **Cost-center attribution** — stamp telemetry with the owning team/cost-center
  (`dt.cost.costcenter`) at the gateway so spend is attributable. You do a guided
  version next in **M8**.

**Hands-on next:** **[M8 — Cost-center stamping](advanced/catalog-b2-cost-center.md)**.

## Slide 2 · Sampling — cost vs fidelity

- Two places to sample: **head** (SDK, at span creation — cheap but blind) and
  **tail** (collector, when the trace completes — informed but buffers
  everything).
- The pattern that survives production: **head generous, tail smart** — keep all
  errors, keep all slow traces (and jackpots), sample the rest — plus the
  **`spanmetrics` connector** computing RED metrics (rate / errors / duration)
  from *every* span **before** sampling drops anything, so dashboards survive
  aggressive sampling.
- You run **tail sampling** next in **M9** (spanmetrics is take-home).

**Hands-on next:** **[M9 — Sampling strategy](module-4.md)**.

## Slide 3 · Fleet management

- You enforced policy by editing Git, validating, applying — the honest
  small-fleet workflow. At dozens of clusters and hundreds of collectors it gets
  a product around it: **OpAMP** (the remote-management protocol for collectors)
  and managed platforms such as **BindPlane**.
- Config as a **versioned artifact**: validated, rolled out **staged** (canary
  first), with history and one-click rollback — same discipline, productized.
- **M10** demos this (OpAMP/BindPlane).

## Slide 4 · Collector pipeline health (B7 — one slide)

- Treat the collector itself as a monitored workload: watch **`memory_limiter`**
  (is it shedding?), the exporter **`sending_queue`** against its capacity
  (`otelcol_exporter_queue_size` approaching `otelcol_exporter_queue_capacity`
  signals backpressure), and **`retry_on_failure`**. Size the queue for your
  backend's worst bad day.
- This is the **pipeline-hygiene** discipline that ties M5–M10 together: canonical
  processor order, a cardinality budget, PII policy at a control point, sampling
  as explicit policy, persistent queues + backpressure.

**Take-home:** **[M5 — the collector as control point](module-3.md)** and
**[M10 — Operating at scale + fleet management](module-5.md)**. For a full
hands-on, the optional
**[B7 — Collector pipeline health](advanced/catalog-b7-collector-health.md)**
exercise walks the health signals end to end.
