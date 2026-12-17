# Central config: the OpAMP bridge → BindPlane Cloud

_Appendix. Prerequisite: [M7 — PII in logs](step-6-pii-logs.md).
This page's assets live under `labs/advanced/step5-pii-redaction/bindplane-opamp/`._

**Goal:** replace hand-rolled, per-collector redaction with **centrally authored**
config that **BindPlane Cloud** pushes to the fleet over OpAMP — and do it on a
**shared Cloud account**, so you learn why each attendee must run a **uniquely
named** bridge. Budget 40 minutes. No self-hosted BindPlane server and no
in-cluster relay: the bridge connects straight out to `wss://app.bindplane.com`.

!!! info "Optional / stretch"
    Step 6's collector-side redaction already satisfies its Definition of done.
    This appendix is for cohorts who want to see fleet-wide config management —
    the pattern you reach for when regex-by-hand stops scaling.

## 1. Why central config

Step 6 masked PII by hand-editing OTTL in `gateway.yaml`. That works for one
collector and three PII shapes. It stops scaling the moment you have:

- **New PII shapes** — every new field means another regex, re-reviewed and
  re-deployed per collector.
- **Per-service rules** — the player service and the dealer service need
  different masking; one YAML file becomes a pile of conditionals.
- **An audit trail** — compliance wants to know *who* changed a redaction rule
  and *when*. A git diff on a collector ConfigMap is not that.

**BindPlane Cloud** authors the config once (a reusable **Mask Sensitive Data**
processor) and **pushes** it to every connected collector over the **OpAMP**
protocol. You stop editing collector YAML; you edit a central config and roll it
out. Cardinality is the enemy and so is config sprawl — this is how you keep the
second one in check.

## 2. Architecture — the bridge and the Cloud

```mermaid
flowchart LR
  subgraph cluster["your casino cluster"]
    COL["operator-managed<br/>collectors"] -->|OTLP| GW["otel-gateway-collector"]
    GW -->|OpAMP| BR["OpAMPBridge<br/>opamp-bridge-PARTICIPANT_ID"]
  end
  BR -->|OpAMP wss :443<br/>Secret-Key auth| BP["BindPlane Cloud<br/>app.bindplane.com<br/>config authoring +<br/>Mask Sensitive Data"]
  BP -.->|pushed config| BR
  BR -.->|remote config| GW
  GW -->|OTLP clean| DT[("Dynatrace")]
```

Only one role matters here:

- **OpAMPBridge** (the *bridge*) runs **in your cluster**. It is the OTel
  Operator CRD that speaks OpAMP on behalf of the operator-managed collectors:
  it reports their effective config up and reconciles remote config down into
  `OpenTelemetryCollector` CRDs. It is an OpAMP **client** only.
- **BindPlane Cloud** is the SaaS control plane at `app.bindplane.com`. The
  bridge opens a single outbound WebSocket to `wss://app.bindplane.com/v1/opamp`
  and authenticates with a **Secret-Key**. There is **no self-hosted BindPlane
  server to install and no in-cluster OpAMP relay** — the Cloud is the server.

!!! warning "You share ONE BindPlane Cloud account with the whole cohort"
    Every attendee's bridge connects to the **same** Cloud account. If two people
    deploy a bridge with the same name/configuration, the bridges collide in the
    Cloud UI and one person's config binding takes over another's. That is why
    **the headline step is making your bridge unique** — see §4.

## 3. Prerequisites — the RBAC + secret manifest

The bridge runs under a dedicated `otel-bridge` ServiceAccount in a `bindplane`
namespace and needs RBAC to manage `OpenTelemetryCollector` CRDs and grant the
collectors it deploys their read permissions. The lab ships this as
`bindplane-rbac.yaml`:

```bash
# Namespace + ServiceAccount + ClusterRoles/Bindings + the bindplane-secrets Secret.
kubectl apply -f labs/advanced/step5-pii-redaction/bindplane-opamp/bindplane-rbac.yaml
```

What that manifest contains and why:

- **`Namespace: bindplane` + `ServiceAccount: otel-bridge`** — the identity the
  bridge Deployment runs as.
- **`ClusterRole/Binding otel-bridge-bindplane`** — lets the bridge create and
  manage `OpenTelemetryCollector` CRDs. The cluster-scoped names carry the
  namespace suffix so a second install in another namespace lands beside this one
  instead of taking over its bindings.
- **`ClusterRole/Binding bindplane-collector-permissions-bindplane`** — the union
  of cluster-read permissions the pushed collectors will need (nodes, pods,
  events, k8s_cluster, …). The operator's admission webhook blocks privilege
  escalation: a requester may only write a collector whose config needs
  permissions the requester itself holds, so **both** the bridge SA and the
  operator's `opentelemetry-operator-controller-manager` SA are bound to it.
- **`Secret: bindplane-secrets`** with a `secret-key` — the bridge reads its
  BindPlane Cloud agent key from here. **The lab ships a placeholder**
  (`<YOUR-BINDPLANE-SECRET-KEY>`); you supply your own in §4.

!!! danger "Never commit a real secret key"
    The `secret-key` in `bindplane-rbac.yaml` is a placeholder on purpose. Set it
    to your own key at apply time and never push a real one to git (prior art:
    the DT token scrub, ISI-6985).

## 4. Make your bridge unique — the headline step

This is the one step you cannot skip on a shared Cloud account. Open
`opampbridge.yaml` and set **two things to your own values**:

```yaml
apiVersion: opentelemetry.io/v1alpha1
kind: OpAMPBridge
metadata:
  name: "opamp-bridge-<PARTICIPANT_ID>"      # ← your PARTICIPANT_ID
  namespace: "bindplane"
spec:
  serviceAccount: otel-bridge
  endpoint: "wss://app.bindplane.com/v1/opamp"
  env:
    - name: BINDPLANE_SECRET_KEY
      valueFrom:
        secretKeyRef:
          name: bindplane-secrets
          key: secret-key
    - name: BINDPLANE_AGENT_ID
      valueFrom:
        fieldRef:
          fieldPath: metadata.uid
  headers:
    Authorization: "Secret-Key ${BINDPLANE_SECRET_KEY}"
    Agent-Id: "${BINDPLANE_AGENT_ID}"
  description:
    non_identifying_attributes:
      service.labels: "configuration=opamp-bridge-<PARTICIPANT_ID>,ephemeral=true"   # ← same id
  capabilities:
    AcceptsRemoteConfig: true
    ReportsRemoteConfig: true
    ReportsEffectiveConfig: true
    ReportsHealth: true
    ReportsStatus: true
```

1. **`metadata.name` → `opamp-bridge-${PARTICIPANT_ID}`.** The operator names the
   bridge Deployment and pods after this, so your agent shows up in BindPlane
   Cloud as `opamp-bridge-<your-id>-…`. Use the same `PARTICIPANT_ID` the other
   labs use (same per-attendee identifier as `k8s.cluster.name`, ISI-7654).
2. **`service.labels` `configuration=` → the same `opamp-bridge-${PARTICIPANT_ID}`.**
   This is the configuration your bridge binds to in BindPlane. Keeping it in
   lockstep with the name is what makes your bridge — and the config pushed to it
   — distinct from everyone else's.
3. **Your own `secret-key`** in `bindplane-rbac.yaml` (§3). The Secret-Key both
   authenticates you and scopes which account/organization the bridge joins.

**Why this is mandatory, not cosmetic:** the cohort shares one Cloud account. If
two attendees both ship the board's original `demo-cluster` name, their bridges
register under the same identity and *the same `configuration` binding* — so a
config one person pushes lands on the other's collectors, and whoever applies
last "wins" the binding. A unique name + your own key keeps your fleet yours.

Apply it (RBAC first, then the bridge):

```bash
# Personalize in place, then apply.
sed -i "s/<PARTICIPANT_ID>/${PARTICIPANT_ID}/g" \
  labs/advanced/step5-pii-redaction/bindplane-opamp/opampbridge.yaml
# set your own key in bindplane-rbac.yaml: secret-key: "<YOUR-BINDPLANE-SECRET-KEY>"

kubectl apply -f labs/advanced/step5-pii-redaction/bindplane-opamp/bindplane-rbac.yaml
kubectl apply -f labs/advanced/step5-pii-redaction/bindplane-opamp/opampbridge.yaml
kubectl -n bindplane rollout status deploy/opamp-bridge-${PARTICIPANT_ID}
```

## 5. Connect & verify

1. **Your bridge appears in BindPlane Cloud.** At `app.bindplane.com`, under the
   connected agents, find `opamp-bridge-<PARTICIPANT_ID>` — distinct from every
   other attendee's. The `otel-gateway-collector` reports its effective config up
   through it.
2. **Attach *Mask Sensitive Data*.** Add the processor to the casino log source
   in BindPlane, configure it for email / PAN / SSN, and **push** the rollout to
   your configuration.
3. **Verify the push landed — `ReportsEffectiveConfig`.** The bridge has
   `ReportsEffectiveConfig: true`, so BindPlane shows the live, running config of
   `otel-gateway-collector` — confirm it now contains the pushed masking
   processor, no manual YAML edit involved.
4. **Verify clean PII in Dynatrace.** Re-run the Step 6 leak-scan DQL; it must
   still return `leaks == 0`, now driven by the pushed config rather than the
   hand-rolled processors:

    ```dql
    fetch logs, from: now() - 1h
    | filter k8s.namespace.name == "casino"
    | filter matchesValue(content, "*@*.*") or matchesValue(content, "*-**-****")
    | summarize leaks = count()
    ```

## 6. Gotchas

- **Unique name + own secret, every time.** On the shared Cloud account a
  duplicate name/configuration silently takes over someone's binding. Keep
  `metadata.name` and the `service.labels` `configuration=` value in lockstep and
  use your own `PARTICIPANT_ID`.
- **Never ship a real secret.** The asset's `secret-key` is a placeholder; supply
  your own at apply time and keep it out of git.
- **`componentsAllowed` is omitted here (allows all).** When set, the bridge
  treats it as a strict allow-list (no `*` wildcard) and rejects anything not
  listed. In a real fleet, set it tight — it is the one rail between a
  central-config mistake and an arbitrary component running in your cluster.
- **This supersedes the hand-rolled redaction.** Once BindPlane owns the config,
  the Step 6 `redaction` / `transform/pii` processors are the *"before BindPlane"*
  baseline — keep them for the exercise, but in a real fleet BindPlane is the
  single source of truth. Running both means two owners for one rule.
- **Bridge/operator consistency.** The operator renders the bridge image, so keep
  the operator current (`OTEL_OPERATOR_VERSION=v0.162.0` in
  `observability/versions.env`). A mismatched bridge can speak a different
  CRD/OpAMP revision and silently fail to apply config.

## Definition of done

- [ ] `bindplane-rbac.yaml` applied (namespace, SA, RBAC, secret) with **your own** key
- [ ] Bridge deployed with a **unique** `metadata.name` = `opamp-bridge-${PARTICIPANT_ID}` and matching `service.labels`
- [ ] Your bridge visible in BindPlane Cloud, distinct from other attendees; collector reports up
- [ ] A *Mask Sensitive Data* config pushed; `ReportsEffectiveConfig` shows it live
- [ ] Leak-scan DQL still returns `leaks == 0`, now driven by the pushed config

Back to the ladder: [M9 — Tail sampling](../module-4.md).
