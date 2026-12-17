# M10 — OpAMP/BindPlane + wrap-up (Perform cut)

_Perform 3h · **2:50–3:00** · 10-minute **presenter demo** + wrap-up. This is a
**core** Perform module, not an optional appendix._

**Where we are:** in [M7](advanced/step-6-pii-logs.md) you scrubbed PII from the
casino logs by hand-editing OTTL in one collector. That works for one collector
and three PII shapes — it stops scaling the moment you have new PII shapes,
per-service rules, and an audit trail to keep. M10 shows the operating model
that replaces hand-rolled redaction: **central config authored once in BindPlane
Cloud and pushed to the fleet over OpAMP**. The presenter drives it live in ten
minutes; the full self-paced walk-through is the
[OpAMP bridge → BindPlane Cloud appendix](advanced/bindplane-opamp.md).

!!! info "Presenter demo — follow along optionally"
    This block is budgeted as a **10-minute presenter demo**. The presenter runs
    it against their own cluster and BindPlane Cloud account. Attendees watch;
    the full hands-on version is the linked appendix for take-home. **If you do
    follow along live, you MUST do the per-participant uniqueness step below
    first** — otherwise your bridge collides with the presenter's.

## Headline step — make your bridge unique (do this even in the demo)

The whole cohort shares **one BindPlane Cloud account**. If two bridges register
with the same name/configuration, they collide in the Cloud UI and one person's
config binding takes over another's — including the presenter's. So the one step
nobody can skip is making the bridge unique **per participant** from
`PARTICIPANT_ID` (the same per-attendee identifier the other labs use for
`k8s.cluster.name`).

Set **two** values to your own `PARTICIPANT_ID` and supply **your own** secret
key, then apply (RBAC first, then the bridge):

```bash
# Personalize in place, then apply.
sed -i "s/<PARTICIPANT_ID>/${PARTICIPANT_ID}/g" \
  labs/advanced/step5-pii-redaction/bindplane-opamp/opampbridge.yaml
# set your own key in bindplane-rbac.yaml: secret-key: "<YOUR-BINDPLANE-SECRET-KEY>"

kubectl apply -f labs/advanced/step5-pii-redaction/bindplane-opamp/bindplane-rbac.yaml
kubectl apply -f labs/advanced/step5-pii-redaction/bindplane-opamp/opampbridge.yaml
kubectl -n bindplane rollout status deploy/opamp-bridge-${PARTICIPANT_ID}
```

- **`metadata.name` → `opamp-bridge-${PARTICIPANT_ID}`** names the bridge
  Deployment and pods, so your agent shows up in BindPlane Cloud as
  `opamp-bridge-<your-id>-…`.
- **`service.labels` `configuration=` → the same `opamp-bridge-${PARTICIPANT_ID}`**
  is the configuration your bridge binds to — keep it in lockstep with the name.
- **Your own `secret-key`** in `bindplane-rbac.yaml` both authenticates you and
  scopes which account the bridge joins.

!!! danger "Never ship a real secret key"
    The `secret-key` in `bindplane-rbac.yaml` is a placeholder
    (`<YOUR-BINDPLANE-SECRET-KEY>`) on purpose. Set your own at apply time and
    never push a real one to git (prior art: the DT token scrub, ISI-6985). The
    bridge talks to `wss://app.bindplane.com/v1/opamp` with **Secret-Key** auth —
    no self-hosted server, no in-cluster relay.

## The 10-minute demo flow

Full detail — the RBAC manifest, the architecture diagram, and the verify DQL —
is in the [appendix](advanced/bindplane-opamp.md). The presenter runs:

1. **Deploy the bridge** with a unique name (the headline step above).
2. **Show your bridge in BindPlane Cloud** — `opamp-bridge-<PARTICIPANT_ID>`,
   distinct from everyone else's, with `otel-gateway-collector` reporting its
   effective config up through it.
3. **Attach *Mask Sensitive Data*** to the casino log source and **push** the
   rollout from the central configuration — no manual YAML edit on the collector.
4. **Verify the push landed live** — `ReportsEffectiveConfig: true` shows the
   running config now contains the pushed masking processor, and the M7 leak-scan
   DQL still returns `leaks == 0`, now driven by central config instead of the
   hand-rolled processors.

!!! note "Checkpoint — `perform-checkpoint-m10`"
    The repo tag **`perform-checkpoint-m10`** marks the known-good state entering
    this module (post-M9). If an earlier module's edits left the demo environment
    in a bad spot, the presenter can reset to it before the demo:

    ```bash
    git switch --detach perform-checkpoint-m10
    ```

    The per-module checkpoint tags are wired by the break-markers/checkpoint-tags
    work (ISI-8398); this module is the final one, so there is no later checkpoint.

## Wrap-up — the enterprise readiness checklist

This is the take-home from *Beyond the Honeymoon: OTel at Enterprise Scale*.
Every item maps to something you touched across M0–M10.

### Configuration safety

- [ ] **One file, in Git, per workload** — declarative SDK config
      (`otel-config.yaml`), not env-var soup, not code (M2).
- [ ] **Validate before apply** — offline validation is the gate
      (`bash observability/validate.sh` → `otelcol validate` under the hood). A
      config that *looks* right can crash-loop a live collector while validation
      passes on the wrong assumption.
- [ ] **Pin versions** — collector, operator, SDKs: `observability/versions.env`
      exists so upgrades are a deliberate act, not an accident.
- [ ] **Every change is a reviewed PR, not a live edit** — app-code fixes go
      opencode → PR/MR → merge → Argo CD sync; collector fixes go opencode →
      validate → `kubectl apply`. The agent drafts; you review the diff and own
      the merge.

### Pipeline hygiene

- [ ] **Canonical processor order** — `memory_limiter` first, no `batch`
      processor, enrichment before filtering (M5).
- [ ] **Cardinality budget** — every metric dimension is a decision; unbounded
      dimensions are rejected at design time or dropped at the control point (M6).
- [ ] **PII policy at a control point** — source-side redaction first,
      collector-side enforcement as the backstop (M7).
- [ ] **Sampling as an explicit policy** — keep-errors / keep-slow /
      probabilistic-baseline, with spanmetrics so RED survives (M9).
- [ ] **Cost attribution at the control point** — `dt.cost.costcenter` /
      `dt.cost.product` stamped once at the gateway, on all three signals (M8).

### Fleet operations

- [ ] **Central config over OpAMP** — you practiced the manual discipline
      (validate → apply → verify) and then productized it with **OpAMP +
      BindPlane Cloud**: deploy a uniquely named bridge, connect the collector,
      and push the pipeline change centrally (this module's demo).
- [ ] **Persistent queues + backpressure** — the gateway exporter ships with
      `sending_queue` and `retry_on_failure`; size them for your backend's worst
      bad day, and let `memory_limiter` shed before the OOM does.
- [ ] **Propagate, always** — W3C tracecontext everywhere; proprietary formats
      only as an explicit, documented exception (M1).

## Where to go next

- The **OTel spec for declarative SDK configuration** — the file format from M2,
  heading toward every language.
- **Collector blueprints** — don't start from blank YAML; start from a reviewed
  reference (this repo's gateway CR is one).
- The **OpAMP spec** and the
  [BindPlane Cloud appendix](advanced/bindplane-opamp.md) for the full fleet
  walk-through and the gotchas.
- The book: *Beyond the Honeymoon: OTel at Enterprise Scale* — the full lifecycle
  of a signal, from first span to fleet policy.

## Definition of done — M10

- [ ] Bridge deployed with a **unique** `metadata.name` =
      `opamp-bridge-${PARTICIPANT_ID}` and matching `service.labels`, using
      **your own** secret key (never a real one in git)
- [ ] Your bridge visible in BindPlane Cloud, distinct from other attendees; the
      collector reports its effective config up
- [ ] A *Mask Sensitive Data* config pushed **from BindPlane**;
      `ReportsEffectiveConfig` shows it live, no pod restart
- [ ] M7 leak-scan DQL still returns `leaks == 0`, now driven by the pushed config
- [ ] You can say in one sentence when local `kubectl apply` is right (one
      collector, one cluster) vs when central OpAMP management is right (fleet)

You took a broken casino to a production-grade, centrally managed pipeline across
one module arc (M0–M10, with two 15-minute breaks): every fix observed in
Dynatrace, produced by the `opencode` agent, reviewed as a diff, landed through
Git (app) or `kubectl` (collector), verified with DQL — and finally pushed from a
fleet manager. Your Codespace and every config you wrote stay yours.

Fill in the session survey before you leave — and if you produce casino telemetry
at work now, you know exactly which honeymoon you are ending.

[← Back to the agenda](index.md)
