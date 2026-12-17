# Central config — BindPlane Cloud via the OpAMP bridge

Lab assets for the advanced-track appendix
**[Central config: the OpAMP bridge → BindPlane Cloud](../../../../docs-site/advanced/bindplane-opamp.md)**.

When hand-maintained regex redaction stops scaling (new PII shapes, per-service
rules, audit requirements), escalate to **BindPlane Cloud** as the central config
manager. Config is authored once and **pushed** to the operator-managed collectors
over OpAMP — via the OTel Operator's **OpAMPBridge**, which connects straight out
to the SaaS endpoint at `wss://app.bindplane.com/v1/opamp` (no self-hosted server,
no in-cluster relay).

> **⚠️ Shared Cloud account — make your bridge unique.** Every attendee connects
> to the SAME BindPlane Cloud account. If two people deploy a bridge with the same
> name/configuration, their bridges collide in the UI and one person's config
> binding takes over another's. Before you apply anything, set the bridge name to
> `opamp-bridge-${PARTICIPANT_ID}` and the Secret to **your own** agent key.

## Topology

```mermaid
flowchart LR
  BR["OpAMPBridge<br/>opamp-bridge-PARTICIPANT_ID"]
  GW["otel-gateway-collector<br/>(operator-managed)"]
  BP["BindPlane Cloud<br/>app.bindplane.com<br/>config authoring +<br/>Mask Sensitive Data"]
  BR -->|OpAMP wss :443| BP
  BP -.->|pushed config| BR
  BR -.->|remote config| GW
  GW -->|OTLP clean| DT["Dynatrace"]
```

- **OpAMPBridge** (`opampbridge.yaml`) — runs in-cluster as the OTel Operator
  `OpAMPBridge` CR; an OpAMP **client** that connects OUT to BindPlane Cloud with
  Secret-Key auth and reconciles pushed config into `OpenTelemetryCollector` CRDs.
  No self-hosted BindPlane server and no in-cluster relay are involved.

## Files

| File | What it is |
|------|-----------|
| `bindplane-rbac.yaml` | Namespace `bindplane` + `otel-bridge` ServiceAccount + ClusterRoles/Bindings + the `bindplane-secrets` Secret (**placeholder** `secret-key` — set your own). Apply FIRST. |
| `opampbridge.yaml` | `OpAMPBridge` CR → `wss://app.bindplane.com/v1/opamp`, Secret-Key + Agent-Id headers, **per-participant** `metadata.name` = `opamp-bridge-<PARTICIPANT_ID>`, matching `service.labels` configuration. `componentsAllowed` omitted (allow all). |

## Deploy

```bash
# 1. Personalize — replace <PARTICIPANT_ID> with YOUR id and set YOUR secret key.
sed -i "s/<PARTICIPANT_ID>/${PARTICIPANT_ID}/g" opampbridge.yaml
# edit bindplane-rbac.yaml: secret-key: "<YOUR-BINDPLANE-SECRET-KEY>" → your key

# 2. RBAC + namespace + secret first, then the bridge.
kubectl apply -f bindplane-rbac.yaml
kubectl apply -f opampbridge.yaml

# 3. Watch the operator reconcile the bridge Deployment.
kubectl -n bindplane rollout status deploy/opamp-bridge-${PARTICIPANT_ID}
```

In BindPlane Cloud, find your agent (`opamp-bridge-<PARTICIPANT_ID>`), attach a
**Mask Sensitive Data** processor to the casino log source, and push; the config
flows Cloud → bridge → `otel-gateway-collector` with no manual YAML edit.

## Notes / gotchas

- **Unique name + own secret are mandatory, not optional.** The shared Cloud
  account is the whole reason: collisions take over bindings. Keep `metadata.name`
  and the `service.labels` `configuration=` value in lockstep.
- **Never commit a real secret.** `bindplane-rbac.yaml` ships a placeholder
  `secret-key`; supply your own at apply time (prior art: ISI-6985 DT token scrub).
- The bridge image/CRD tracks the operator release line (`OTEL_OPERATOR_VERSION`
  `v0.162.0` in `observability/versions.env`) — the operator renders the bridge
  image, so keep the operator current.
- This **supersedes** the hand-rolled `redaction`/`transform/pii` once BindPlane
  owns the config; keep the Step-6 processors as the "before BindPlane" baseline
  for the exercise.
- `componentsAllowed` is omitted here (allows all components). Set it to a strict
  allow-list in a real fleet to keep central config from running arbitrary
  components in your cluster.
