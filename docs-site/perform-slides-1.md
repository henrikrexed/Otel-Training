# Slides — the honeymoon problem & the fix loop

!!! abstract "Slides block · 0:00–0:07 · 7 min · instructor-led, no hands-on"
    Speaker notes for the opening block. One slide per `##` below. Attendees
    watch; the first hands-on is **[M0 — Environment setup](setup.md)**. Full
    running order is on the **[agenda](index.md)**.

## Slide 1 · The honeymoon curve

- Every OpenTelemetry rollout follows the same curve. **The honeymoon:** a
  quickstart gets traces flowing, dashboards light up, everyone is happy.
- Then **reality arrives** — a service drops off the trace, a metric dimension
  explodes into millions of series, an email address shows up in a log.
- Nobody knows *which config surface* fixes it, because the config was never
  really **owned** — it was copied.

> Talk track: "it works in the demo" and "it works at scale" are two different
> projects. Today is about **owning** the config — and the two forces that decide
> observability's future are **cost** and **quality**.

## Slide 2 · Today's premise

- The **Vegas Casino** you are running has **real defects, planted on purpose**.
- You will **diagnose them in Dynatrace**, **fix them in configuration — never in
  application code** — and **verify each fix in the tenant**.
- Mantra: *a fix that does not show up in Dynatrace did not happen.*

## Slide 3 · The fix loop

Every hands-on module runs the same loop:

**Problem → Opencode → Review → Apply → Verify**

- **Problem** — reproduce the defect in Dynatrace (trace gap, series explosion,
  PII in a log).
- **Opencode** — drive the `opencode` agent with a numbered prompt to produce the
  config change.
- **Review** — read the diff; you own what you ship.
- **Apply** — commit to Gitea; Argo CD rolls it out (GitOps, same as prod).
- **Verify** — confirm the fix landed in Dynatrace.

## Slide 4 · The next three hours

- 180 minutes, two breaks. The twist: one code change you make before Break 1
  rebuilds your *own* service image while you are away — you verify it live in
  Dynatrace when you return.
- Up first: **[M0 — Environment setup](setup.md)** — Codespace, kind cluster,
  Dynatrace connected, `opencode` dry run, casino deployed.

**Take-home:** the honeymoon narrative in full on the
**[landing page](index.md)**.
