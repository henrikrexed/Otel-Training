# Ship a span — the M1 + M2 capstone

_Perform 3h cut. This page closes the **M1 + M2** block (`0:22–0:37` in the
[agenda](index.md#what-you-will-build)). It reuses two assets you already have:
the governed money-path span from
[M2 Exercise B](module-2.md#exercise-b-the-money-path-span-driven-by-the-ai-agent)
and the in-cluster build loop from the
[Local CI/CD appendix](advanced/gitea-local-cicd.md). Nothing new to learn — you
**run the full loop end-to-end** on your own cluster._

!!! tip "Perform cut vs. full lab"
    This is the **3-hour Perform cut**. In the self-paced lab, adding the span
    ([M2 Ex B](module-2.md#exercise-b-the-money-path-span-driven-by-the-ai-agent))
    and the rebuild-from-source loop
    ([Local CI/CD appendix](advanced/gitea-local-cicd.md)) are separate pages.
    Here they are one capstone: you commit a span **before Break 1**, your
    cluster rebuilds *your* image while you are away, and you verify it live in
    Dynatrace when you return.

## The twist — your build runs in the background

The payoff of this capstone is **timing**. You commit the span now; the build
takes minutes; you spend that time on slides, M4, and the break — then verify the
result. Nothing to babysit.

| When | What you do | What the cluster does |
|---|---|---|
| `0:22–0:37` (now) | Add `casino.slots.spin`, open a PR, **merge it** | Gitea Actions starts building your slots image |
| `0:37–0:45` Slides | Semantic conventions (M3 in brief) | Build + push to Gitea Packages |
| `0:45–1:05` [M4 Weaver](advanced/step-3-weaver-pipeline.md) | Govern the `casino.*` registry | CI write-back → Argo CD rolls your image |
| `1:05–1:20` ☕ Break 1 | Coffee | Pods settle on *your* build |
| `1:20–1:30` Slides (M5) | **Reveal** | You run the verify DQL — the span is there |

!!! warning "Prerequisite — a healthy local CI/CD loop (checked at M0)"
    This capstone rebuilds your image **inside the cluster** on the Gitea Actions
    runner and the in-cluster Gitea Packages registry. Both must be healthy —
    the `.gitea/workflows/casino-images.yml` workflow ships on `main`, and the
    [M0 pre-flight](setup.md) gates the runner. If the runner is down or the
    registry is unreachable (a historically fragile path), **the presenter demos
    this loop instead** and you verify against the presenter's build after the
    break — the lesson (code change → your image → your cluster) is identical.

## The loop you are about to close

```mermaid
flowchart LR
  prob["① Problem<br/>slots money-path has<br/>no governed span"]
  oc["② Opencode<br/>add casino.slots.spin<br/>(otel-instrumentation skill)"]
  rev["③ Review<br/>read the diff"]
  apply["④ Apply<br/>PR → merge → Gitea CI<br/>builds image → Argo rolls it"]
  verify["⑤ Verify<br/>(after Break 1)<br/>span in Dynatrace"]
  prob --> oc --> rev --> apply -. "builds across slides + M4 + break" .-> verify
```

This is the same **Problem → Opencode → Review → Apply → Verify** loop from every
module — here the *Apply* step is the full rebuild-from-source pipeline, and
*Verify* is deferred to after the break so the build has time to run.

## ① Problem — the slots money-path has no governed span

Stock slots already hangs an ad-hoc `slots_spin` span off the `Spin` call
carrying raw `game.*` attributes (`game.bet_amount`, `game.payout`, …). The
money-path is visible, but the names are **ad-hoc and ungoverned** — nothing
enforces them, and the next game emits its own dialect. You add a child span
that carries the domain under a **governed business convention** you can slice on
reliably and that [M4 (Weaver)](advanced/step-3-weaver-pipeline.md) can guard:

```mermaid
flowchart TB
  subgraph before["Before — ad-hoc slots_spin"]
    b1["Spin (gRPC)"] --> b2["slots_spin<br/>raw game.* — ungoverned names"]
  end
  subgraph after["After — governed convention"]
    a1["Spin (gRPC)"] --> a2["casino.slots.spin<br/>game · bet · outcome · payout"]
  end
```

## ② Opencode — add the span

Clone your casino repo if you have not (the
[one-time setup from M1](module-1.md#the-fix-drive-it-with-opencode-ship-it-through-gitea)),
`cd` into `~/casino`, and drive the agent at the slots service source with the
`otel-instrumentation` skill — the prompt names the **goal**, the **target
file**, and the **skill**:

```bash
opencode run "Using the otel-instrumentation skill: in the vegas-slots-service \
/spin handler, wrap the draw and payout in a child span 'casino.slots.spin' with \
@opentelemetry/api. Set attributes casino.game.name, casino.bet.amount, \
casino.outcome, casino.payout.amount; add a 'jackpot' span event on a jackpot; \
set span error status on failures. Keep the existing response shape."
```

## ③ Review — read the diff

In build mode `opencode` writes the change straight into the working tree. **Read
the diff before you ship it** — this is a real pipeline; a bad edit builds and
deploys just as faithfully as a good one.

```bash
git diff
```

The target shape (from `after.slots-index.js`) and the exact attribute names are
in [M2 Exercise B §③](module-2.md#3-review-read-the-diff_1) — keep
`casino.game.name` / `casino.bet.amount` / `casino.outcome` /
`casino.payout.amount` exactly as written, or the M4 Weaver registry check will
flag drift.

!!! warning "If the agent gets it wrong — steer it back, don't hand-fix"
    - **Attribute dropped or renamed** (`casino.game` instead of
      `casino.game.name`): *"use exactly these four keys, dotted:
      casino.game.name, casino.bet.amount, casino.outcome, casino.payout.amount."*
    - **No error path**: *"wrap the body in try/catch and set
      SpanStatusCode.ERROR + recordException on failure."*
    - **Response shape changed**: *"keep the existing `res.json({ outcome, payout })`
      response untouched."*

    Re-run `opencode` with the correction rather than hand-editing.

## ④ Apply — PR → merge → Gitea Actions builds → Argo rolls it

You edited **slots service source** (`apps/casino/**`), not a manifest — so this
is **Branch B**: merging triggers an image **build**, not a direct manifest sync.
Ship it from inside `~/casino` through your git host (Gitea fallback):

```bash
gitea-pr.sh "feat(slots): add casino.slots.spin money-path span"
```

!!! tip "Ship it — Branch B (`apps/casino/**` code)"
    Open the PR/MR and **merge it** — in Gitea the image CI does **not** run on
    the PR. Merging `apps/casino/**` to `main` triggers the image CI (Gitea
    Actions `casino-images`); **watch that run go green** — it builds the images,
    tags `:<sha>`, and writes `:<sha>` back into `k8s/`. Only then does Argo CD
    sync and the slots pods roll to the new image (hit **Refresh** at
    `http://localhost:30002` to nudge the poll). Full flow:
    [the GitOps loop](setup.md#ship-it).

The redeploy is **automatic** — you never hand-edit a manifest. The default
casino already runs from the in-cluster Gitea registry (baseline images mirrored
`ghcr.io` → `gitea.local:30001` at bootstrap, ISI-7881); the CI `write-back k8s
tag` job rewrites the slots image ref to your new `:<commit-sha>` and commits it
to `main` with `[skip ci]` (ISI-7882). **That commit is what makes Argo CD roll
your build** — the running tag flips from the mirrored baseline to your commit
SHA. The mechanics (CI matrix, Gitea Packages, write-back, the
`gitea.local:30001` alias) are the subject of the
[Local CI/CD appendix](advanced/gitea-local-cicd.md) — read it on the break if
you want the detail.

!!! note "Do not wait at the terminal"
    This is the whole point of the capstone — **walk away**. The build runs
    across the semantic-conventions slides, [M4](advanced/step-3-weaver-pipeline.md),
    and Break 1. Confirm the Actions run *started* (green or running in the Gitea
    **Actions** tab, `http://localhost:30001/casino/casino/actions`), then move on.
    You verify the result after the break.

??? note "Optional checkpoint tag — `perform-checkpoint-m2-ship`"
    Falling behind, or the loop is wedged? The training repo carries a checkpoint
    tag **`perform-checkpoint-m2-ship`** marking the repo state with the span
    already committed, so the presenter (or you) can fast-forward to a known-good
    point and still verify after the break. The break-marker and checkpoint-tag
    mechanics are defined in the Perform break notes (ISI-8398).

## ⑤ Verify — after Break 1, in Dynatrace

When you return from Break 1 (the M5 slide block), play a few rounds of slots to
generate traffic, then run in a Grail **Notebook** against the training tenant
(filter to your cluster):

```dql
fetch spans
| filter k8s.cluster.name == "<PARTICIPANT_ID>"
| filter span.name == "casino.slots.spin"
| summarize spins = count(), avgPayout = avg(toDouble(casino.payout.amount)) by { casino.outcome }
```

- **Before:** the query returns **no rows** — the *governed* `casino.slots.spin`
  span did not exist on the mirrored baseline image.
- **After:** one row per `casino.outcome` (`win` / `lose` / `jackpot`) with
  payout aggregates, and the `casino.slots.spin` span appears as a **child of the
  slots `Spin` server span** in the distributed trace — served by the image
  **your** cluster built while you were on the break.

That is the end-to-end proof: your code change → your image → your cluster →
your span in Dynatrace, with nothing leaving the Codespace.

!!! tip "Dig deeper — enrich the span (take-home)"
    [Catalog A4 — Exceptions / span-events](advanced/catalog-a4-exceptions-span-events.md)
    builds directly on `casino.slots.spin`: make a failing settlement record the
    exception as a span event (`exception.type` / `.message` / `.stacktrace`) and
    flip the span status to ERROR, so the money-path tells the truth when it
    breaks. Same Problem → Opencode → Verify loop, same ship-it pipeline.

## Definition of done

- [ ] You drove `opencode` to add the governed `casino.slots.spin` child span to
      the slots `/spin` handler and read the diff before shipping.
- [ ] You opened a PR on the in-cluster Gitea repo and **merged it**, and the
      Gitea Actions `casino-images` run started building your image.
- [ ] You **did not wait** — the build ran across the slides, M4, and Break 1.
- [ ] After the break, the verify DQL returns one row per `casino.outcome`, and
      the span appears as a child of the slots `Spin` server span in Dynatrace.
- [ ] You can explain why merging `apps/casino/**` triggers a *build* (Branch B)
      while a manifest change (Branch A) is a direct Argo sync.

Next: [Slides — semantic conventions (M3)](index.md#what-you-will-build), then
[M4 — Semantic conventions with Weaver](advanced/step-3-weaver-pipeline.md).
