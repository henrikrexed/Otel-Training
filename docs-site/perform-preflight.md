# Pre-flight checklist — read this **before** workshop day

**Goal:** arrive with a working seat. Everything in the Perform 3h cut runs in
**your browser** — a GitHub Codespace with a kind cluster, the casino, the OTel
collectors, Argo CD and an in-cluster Gitea — so nothing is installed on your
laptop. But that seat only exists if a handful of accounts, tokens and
per-attendee identifiers are in place first. Work top to bottom; each box is a
yes/no you can confirm yourself. The full procedure for every item lives in
[M0 — Environment setup](setup.md); this page is the short list of what to have
ready and how to prove it.

!!! tip "Do this the day before, not at 0:00"
    The 180-minute clock starts at the first slide. A codespace cold-boot plus
    cluster bring-up takes several minutes, and a missing token or an unassigned
    `PARTICIPANT_ID` can cost you the first module. Run the checks below the day
    before so a helper can fix anything while there is still time.

## 1. GitHub account + a **fork** of the training repo

- [ ] You have a GitHub account you can sign in to **in the browser**.
- [ ] **Codespaces is enabled** on that account and you have quota left (free
      accounts get a monthly core-hour allowance; a running 4-core codespace
      consumes it). If your org disables Codespaces, ask the facilitator.
- [ ] You have **forked** the training repository into your own GitHub account
      (**Fork** on the repo page). You launch the codespace from **your fork** so
      you own the branches and PRs you will push during the lab.

!!! note "Two forks, two hosts — don't confuse them"
    The **GitHub fork** above is where your *codespace* runs. Separately, M0
    has you fork the **casino** project on **GitLab** (the GitOps source Argo CD
    syncs). The in-cluster **Gitea** is the offline fallback for that casino
    repo. The pre-flight concern here is only the **GitHub** fork + Codespaces;
    the GitLab casino fork is set up inside M0.

## 2. Dynatrace tenant access + the three `DT_*` **platform** tokens

Everyone shares one Dynatrace tenant. You need tenant access in the browser and
three **platform tokens** (`dt0s16`) set as **Codespace secrets** on your GitHub
fork **before** you create the codespace. They are **not** interchangeable — each
is minted separately with a different scope set (full contract:
[setup.md § Environment variables](setup.md#environment-variables)).

- [ ] You can sign in to the shared **Dynatrace tenant** (`DT_TENANT`,
      `https://<id>.live.dynatrace.com`) in the browser.
- [ ] **`DT_OPERATOR_TOKEN`** — platform token with
      `fleet-management:*` + `settings:objects:*`. Used by the Dynatrace Operator
      (K8s monitoring, M10).
- [ ] **`DT_INGEST_TOKEN`** — platform token with
      `openpipeline:{traces,metrics,logs,events}:ingest` + `storage:metrics:write`.
      Used by the OTel collectors' OTLP exporter **and** the operator's data-ingest
      key (telemetry export, M5–M9).
- [ ] *(Optional, dtctl labs only)* **`DT_PLATFORM_TOKEN`** — platform token with
      the storage-read + settings/document scopes listed in
      [setup.md](setup.md#dt_platform_token-scopes-user-permissions-and-whether-you-need-it).
      Skip unless you are running the catalog C-series (DQL / SLO / dashboard /
      alert) exercises.

!!! warning "The token's **user** must already hold the listed permissions"
    A Dynatrace platform token can only carry scopes its **creating user**
    already has. If your account lacks (say) `settings:objects:write`, a token
    you mint with that scope checked is still refused it and the matching lab
    will 403. On a shared training tenant the facilitator normally binds these
    permissions to your user in **Account Management → Identity & access
    management → Policies** before the session — confirm with them if you minted
    your own tokens.

## 3. Your `PARTICIPANT_ID` / `K8S_CLUSTER_NAME` is assigned

- [ ] You have been handed a unique **`PARTICIPANT_ID`** (a DNS-label-safe id).
      It names your kind cluster, stamps `k8s.cluster.name` on your telemetry, and
      names your DynaKube — it is **how you find your own data** in the shared
      tenant. Blank → everything defaults to `otel-training` and collides with
      every other attendee. (`K8S_CLUSTER_NAME` / `KIND_CLUSTER_NAME` override it
      if the organizers set one.)

## 4. Your codespace boots clean

Create the codespace from **your GitHub fork** (**Code → Codespaces → Create
codespace on main**) and wait for post-create to finish. Then confirm, in the
codespace terminal:

- [ ] **Secrets are present** — `env | grep -E 'DT_TENANT|DT_OPERATOR_TOKEN|DT_INGEST_TOKEN|PARTICIPANT_ID'`
      lists all four names.
- [ ] **The kind cluster is healthy** — `kubectl get nodes` shows the node
      `Ready`, and `kubectl get pods -A` has no crash-looping pods. (The one-shot
      bring-up is covered in M0; `gitops/verify.sh` is the full gate.)
- [ ] **`opencode` answers** — `opencode run "reply with the single word READY"`
      returns a completion (the **dry run** from M0's tip). Every module from M1
      on drives `opencode`; if this hangs or errors, nothing else works — see
      [Troubleshooting](troubleshooting.md#workshop-llm-proxy-opencode).

## 5. Gitea Actions runner is registered + healthy

The **"Ship a span" capstone** (M1/M2, verified live after Break 1) only
redeploys your service if the in-cluster CI can build your image. That needs the
Gitea Actions runner online and the build workflow present:

- [ ] **Runner Deployment is Available** —
      `kubectl -n gitea get deploy gitea-act-runner` shows `1/1` ready.
- [ ] **Runner is registered + heartbeating** —
      `kubectl -n gitea logs deploy/gitea-act-runner -c runner` shows a
      `runner ... registered` / `declare successfully` / `ping ... success` line.
      If the Deployment is missing or 0 replicas, run
      `bash gitops/install/register-gitea-runner.sh`.
- [ ] **The build workflow is present** — the repo ships
      `.gitea/workflows/casino-images.yml` (the `casino-images` Actions job that
      builds the image, tags it `:<sha>` and writes the tag back into `k8s/`).

!!! note "Why this matters for the capstone"
    The capstone is a **Branch B** change (casino application code): merge →
    `casino-images` CI builds + commits the `:<sha>` write-back → Argo CD syncs →
    pods roll. Without a healthy runner the CI never runs, the image never
    rebuilds, and the span you shipped before the break never appears when you
    verify after it. Full flow: [setup.md § Ship it](setup.md#ship-it).

## Nothing is installed locally

- [ ] You are doing all of the above **in a browser** — GitHub, the Codespace
      web editor + terminal, the Dynatrace UI, and the forwarded ports
      (`30000` casino, `30001` Gitea, `30002` Argo CD). No local Docker,
      `kubectl`, or cloud CLI is required.

---

**All boxes checked?** You are workshop-ready. The full step-by-step for every
item above is [M0 — Environment setup](setup.md); start there if any check
failed.
