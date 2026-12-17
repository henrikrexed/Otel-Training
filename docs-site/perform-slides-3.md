# Slides — the collector as control point & cardinality

!!! abstract "Slides block · 1:20–1:30 · 10 min · instructor-led · after Break 1"
    Speaker notes for the post-break block. Open with the **ship-a-span reveal**,
    then frame the collector and the high-cardinality exercise that follows (M6).

## Slide 1 · Reveal — what shipped while you were away

- Your **ship-a-span** build finished during the break. In Dynatrace open
  **Distributed traces**, filter to your `K8S_CLUSTER_NAME`, and find the new
  span on a game transaction.
- You just watched the full loop the environment gives you:
  **code change → Gitea CI builds the image → Gitea registry → Argo CD deploys →
  verified in Dynatrace** — all while you were on a coffee break.

## Slide 2 · The collector pipeline (M5 concepts, slides-only)

- A collector pipeline is `receivers → processors → exporters`, per signal.
  Canonical processor order:
  **`memory_limiter` first → enrichment → filtering/transform → aggregation →
  exporter (batching in `sending_queue`, not a `batch` processor).**
- One line each: shed load before spending memory on it; you cannot filter on an
  attribute you have not added yet; batch once, after all mutation.
- **Thesis:** the collector is a **control point** — the one place between every
  workload and the backend where you can enforce policy fleet-wide.

**Take-home:** **[M5 — The collector as control point](module-3.md)** for the
full Concepts + Tour, and **[M10 — Operating at scale](module-5.md)** for the
fleet-management end of the same discipline.

## Slide 3 · Cardinality — the metric that ate the tenant

- Framing for the hands-on that follows (**M6**): a metric dimension
  (`player_id` on `casino.bet.amount`) explodes into **one series per player** —
  millions of series, runaway cost, slow queries.
- You fix it **twice**: drop the unbounded dimension **at the SDK**, then
  **backstop it at the collector** so policy holds even if a workload regresses.
- **Dynatrace check (preview):** in **Metrics**, split `casino.bet.amount` by
  `player_id` — watch the series count; after the fix, new datapoints stop
  carrying `player_id` and the `game` dimension survives, so you lose nothing you
  actually chart.

**Hands-on next:** **[M6 — Taming high-cardinality metrics](module-3.md)**.
