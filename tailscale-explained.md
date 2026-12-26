# Tailscale — A Structured Understanding Guide

> **How to use this file.** This is a self-contained study guide, not a reference manual. Read it top to bottom. When you hit a ⏸️ **Checkpoint** or 🔒 **Gate**, stop reading, answer the question **in your own words in chat**, and wait for evaluation. The AI will grade your answer and tick the box in the Progress table below. Do not read ahead before attempting a checkpoint — reading ahead makes you *feel* like you understand while removing the chance to find out that you don't.
>
> **Concept type:** Complex framework (networking system). All 6 phases are included.
> **Practice modes:** 🔧 Build + 🔍 Deconstruct + 🎲 Simulate.
> **Relevance to this workspace:** `tailscale-https.md` in this repo is a live Tailscale deployment decision for the Mate 9 home server. Phase 4 and 5 exercises use that real situation as the case material.

---

## 📊 Progress

- [ ] [**Phase 1: Establish Cognitive Anchors**](#phase-1-establish-cognitive-anchors)
  - [ ] [Step 1: Definition Segmentation](#step-1-definition-segmentation)
  - [ ] [Step 2: Purpose Inquiry](#step-2-purpose-inquiry)
  - [ ] ✅ [Checkpoint 1](#checkpoint-1)
- [ ] [**Phase 2: Build Structural Framework**](#phase-2-build-structural-framework)
  - [ ] [Step 3: Element Deconstruction & Stakeholder Mapping](#step-3-element-deconstruction--stakeholder-mapping)
  - [ ] [Step 4: Process Restoration](#step-4-process-restoration)
  - [ ] ✅ [Checkpoint 2](#checkpoint-2)
- [ ] [**Phase 3: Establish Association Network**](#phase-3-establish-association-network)
  - [ ] [Step 5: Analogical Transfer](#step-5-analogical-transfer)
  - [ ] [Step 6: Contrastive Distinction](#step-6-contrastive-distinction)
  - [ ] ✅ [Checkpoint 3](#checkpoint-3)
- [ ] [**Phase 4: Validation and Deepening**](#phase-4-validation-and-deepening)
  - [ ] [Step 7: Case Analysis](#step-7-case-analysis)
  - [ ] ✅ [Checkpoint 4](#checkpoint-4)
  - [ ] 🔒 [Step 8: Feynman Gate](#step-8-feynman-gate)
- [ ] [**Phase 5: Applied Practice**](#phase-5-applied-practice)
  - [ ] [Step 9: Practice Design & Execution](#step-9-practice-design--execution)
- [ ] [**Phase 6: Integration Test**](#phase-6-integration-test)
  - [ ] [Step 10: Integration Test (Capstone)](#step-10-integration-test)

---

# Phase 1: Establish Cognitive Anchors

## Step 1: Definition Segmentation

### Three core keywords

| Keyword | What it means | Why it matters |
|---|---|---|
| **Overlay (覆盖网络)** | A virtual network built *on top of* the existing Internet, not a replacement for it | Your devices keep their real IPs (192.168.x.x, 4G, hotel Wi-Fi) *and* get a second, stable "internal" address |
| **Mesh (网状)** | Every device talks to every other device directly, peer-to-peer — no central data hub | No hairpin bottleneck, no "the VPS is down so everything is down" |
| **Identity-driven (身份驱动)** | Access is decided by *who/what the device is* (SSO login + tags + policy file), not by IP subnets, firewall rules or port forwards | This is the actual invention. WireGuard is the transport; **the product is the identity + policy plane** |

### What Tailscale is absolutely NOT

- ❌ **Not a VPN server you deploy.** There is nothing to configure on your router, no port to open, no certificate authority to run.
- ❌ **Not a proxy or tunnel tool.** ngrok/frp expose *one port* to the whole public Internet. Tailscale exposes *nothing*; only devices in your tailnet can even see the port.
- ❌ **Not a new encryption protocol.** It is WireGuard, unmodified, doing the encryption. Tailscale did not invent crypto here.
- ❌ **Not "just SaaS".** The data path can be entirely peer-to-peer; the vendor only ever coordinates.
- ❌ **Not a public IP service.** `100.x.y.z` addresses are non-routable on the public Internet by design (they live in the CGNAT block).

### One-sentence preliminary definition

> **Tailscale is a control plane that turns a set of devices you have logged into into a private, end-to-end-encrypted WireGuard mesh network, with zero manual network configuration.**

### Best analogy: the company PBX (internal extension phone system)

Imagine a company where every employee gets an **internal extension number**. You dial `8021` and reach a colleague — you never need their street address, and it doesn't matter which building or which city they are physically in. The front desk keeps the **directory** ("8021 = Alice, currently in Shanghai office"), and if two people can't get a direct line, the operator **relays** the call through the switchboard (slower, but it still connects).

**Similarities (what maps cleanly):**

| PBX | Tailscale |
|---|---|
| Internal extension number | `100.x.y.z` tailnet IP + MagicDNS name |
| Front desk directory | Coordination server (the network map) |
| Direct line between two extensions | Direct WireGuard path (peer-to-peer, hole-punched) |
| Operator / switchboard relay | DERP relay (used only when direct fails) |
| "Only employees can dial internal numbers" | ACL / grants policy file |
| You get a desk phone when you join the company | You join the tailnet when you log in via SSO |

**Differences (where the analogy breaks — important, don't over-trust it):**

1. **PBX is L3-blind and physical.** Tailscale is an *IP layer* network: once connected, it's not just "calls" — any TCP/UDP port, SSH, HTTP, SMB, database, gRPC all work unchanged.
2. **Tailscale is end-to-end encrypted.** The switchboard (DERP) relays *ciphertext* it cannot read. A real operator hears your conversation.
3. **The directory is not a gatekeeper for traffic.** After the key exchange, traffic flows without asking the front desk again. The control plane can be offline while your existing connections keep working.
4. **Addresses are stable, locations are not.** Your extension number never changes when you move from home Wi-Fi to 4G ("roaming"), even mid-connection.

> **Mental hook to keep:** *Extension numbers + a directory + a switchboard, but encrypted, IP-level, and self-healing when people move.*

---

## Step 2: Purpose Inquiry

### Why #1 — What specific problem does it solve?

**"I have devices in different private networks, and I want them to reach each other directly and securely, without a public IP, without opening ports, and without becoming a network engineer."**

Concretely, the recurring pain: a home server behind a home router (NAT, no static public IP), a laptop on café Wi-Fi, a phone on 4G. Every one of them is behind at least one NAT. None of them can be dialed from outside. Yet you want `ssh home-server` from anywhere, on any network, without thinking about it.

### Why #2 — How did people solve this before?

Four generations of workarounds:

1. **Port forwarding + DDNS.** Open a port on the router, point a dynamic DNS name at your home IP.
2. **A hub VPS running OpenVPN / IPsec / WireGuard.** Rent a public server, all devices dial into it, traffic is routed hub-and-spoke.
3. **Reverse tunnels** (`ssh -R`, frp, ngrok, Cloudflare Tunnel). The internal machine dials *out* and publishes a port.
4. **Other mesh products** (ZeroTier, Nebula, tinc). Overlay networks with a coordination-ish component.

### Why #3 — What were the fatal flaws?

| Old approach | Fatal flaw |
|---|---|
| Port forwarding + DDNS | Exposes the service to **the entire Internet**. Shodan finds it in hours. Also breaks with CGNAT (many ISPs no longer give you a real public IP at all) and with IPv4 address churn |
| Hub VPS (OpenVPN/IPsec) | **Hairpin topology**: phone → VPS → home. Latency doubles, VPS bandwidth caps all traffic, and *the VPS is a single point of failure*. Plus: certificate/PKI management, static config files, per-client provisioning, and every mobile IP change needs a reconnect |
| Reverse tunnels | Solves "publish a port", not "build a network". You need one tunnel per service, the URL is public, auth is your problem, and device-to-device (not just browser-to-service) doesn't work |
| ZeroTier / Nebula / tinc | Closer, but: different protocol (ZeroTier is L2-ish, custom crypto; Nebula needs you to run a lighthouse + manage CA), and the *policy* story is usually "write firewall rules", which is exactly the complexity you were trying to escape |

### Cost of inaction

If you don't solve this, one of these happens — all of them are bad:

- You **can't reach** your home services when away (or only via a third-party relay you don't control).
- You **do** open ports, and now a `:8082` admin panel with no rate limiting is on the public Internet.
- You maintain a **hub VPS** forever, paying for bandwidth you didn't need and debugging it at 2 a.m.
- You re-derive the same ad-hoc `ssh -R` command every time the tunnel dies.

### Core value proposition in one sentence

> **Tailscale converts "networking configuration" into "logging in" — the network follows your identity, encrypts itself end-to-end, and routes itself peer-to-peer, so the only thing you configure is a policy file.**

---

> ---
> ⏸️ **Checkpoint 1** — Stop. Answer in chat, in your own words:
>
> 1. What is Tailscale in one sentence (not a definition you memorized — a sentence you could say out loud to a colleague)?
> 2. Why does it exist? Name the specific problem and **one** fatal flaw of the pre-Tailscale workaround.
> 3. Give your own analogy (not the PBX) and state **one** place where your analogy breaks down.
>
> **Pass criteria:** you correctly separate "encryption/transport" from "coordination/policy", and your analogy break-down shows you know it is an IP-level network, not a single-purpose tunnel.
> ---

---

# Phase 2: Build Structural Framework

## Step 3: Element Deconstruction & Stakeholder Mapping

### Core components (6)

| # | Component | Role | Notes |
|---|---|---|---|
| 1 | **Client / node** (`tailscaled` daemon + CLI or GUI app) | Runs WireGuard, holds keys, applies the network map, does NAT traversal | Open source (BSD-3). `tailscaled` is the daemon; `tailscale` CLI is the control surface |
| 2 | **Node keys** (WireGuard keypair + node key) | Cryptographic identity of the device | **The private key never leaves the device.** If it did, anyone could impersonate that node. The control server only ever sees public keys |
| 3 | **Coordination server (control plane)** | Device discovery, authentication, public-key distribution, policy/route distribution, NAT-traversal endpoint exchange, DERP region assignment | Proprietary SaaS by default; **Headscale** is the open-source, self-hosted reimplementation |
| 4 | **DERP relays** | Encrypted packet relay used **only when** a direct path can't be established | DERP = "Designated Encrypted Relay for Packets". Runs over HTTPS/443, so it works through almost any firewall. Also new in recent versions: **peer relays** (another device in your tailnet as relay) |
| 5 | **Tailnet + MagicDNS** | The namespace your devices live in; DNS name resolution for nodes | `100.64.0.0/10` address space; MagicDNS resolver at `100.100.100.100`; names look like `mate9.<tailnet>.ts.net` |
| 6 | **Policy file (ACL / grants) + tags** | Who may reach whom, on which ports, and which devices are "resources" rather than "people" | Lives in the admin console; distributed by the control server; **default with no policy = allow all** |

### Optional structural extensions (features that change topology)

| Feature | Structural effect |
|---|---|
| **Subnet router** | One node advertises a whole LAN (`192.168.123.0/24`) into the tailnet — other devices can reach devices *that don't run Tailscale* |
| **Exit node** | One node becomes the default Internet egress for other devices (privacy VPN behaviour; also handy on hostile Wi-Fi) |
| **Taildrop** | File transfer between your own devices, peer-to-peer |
| **Tailscale Serve / Funnel** | Serve: expose a local service *inside the tailnet* over HTTPS with a real cert. Funnel: expose it to the **public Internet** (this re-opens the attack surface — use deliberately) |
| **Tailscale SSH** | SSH authz via the tailnet identity, no SSH keys to distribute (`tailscale up --ssh`) |
| **Tailnet Lock** | Removes trust in the coordination server for node admission (signing keys held by your devices) — a security/complexity trade-off |
| **`tailscale cert`** | Requests a Let's Encrypt certificate for `<node>.<tailnet>.ts.net` — **this requires the official Tailscale control plane's Cert API** |

### Stakeholders / roles

| Role | Who | Cares about |
|---|---|---|
| **Tailnet owner / admin** | You | Policy file, key expiry, who's in the tailnet |
| **Member / user** | You, family, teammates (up to 6 on the free Personal plan) | "It just works" on their devices |
| **Human device** | Laptop, phone | Roaming, battery, sleep/wake |
| **Tagged resource** | Servers, exit nodes, subnet routers | Long-lived, key-expiry disabled, no interactive login |
| **Control-plane operator** | Tailscale Inc. (official) **or you** (Headscale) | Availability, Cert API availability, data residency |
| **DERP operator** | Tailscale Inc. (or your own DERP nodes) | Latency when direct fails |

### Structural diagram: control plane vs data plane

The single most important structural fact: **these are two different networks.**

```mermaid
flowchart TB
    subgraph CP["Control plane — small, chatty, HTTPS"]
        CS["Coordination server<br/>auth, key exchange, network map, policy"]
        POL["Policy file / ACL / tags"]
        POL --> CS
    end

    subgraph DP["Data plane — big, fast, WireGuard"]
        A["Phone 100.64.0.11"]
        B["Laptop 100.64.0.12"]
        C["Mate9 / home server 100.64.0.33"]
        D["DERP relay"]
        A <-->|"direct: hole-punched UDP"| C
        B <-->|"direct"| C
        A -.->|"fallback only"| D
        D -.-> C
        B <-.->|"fallback only"| D
    end

    A -. "network map (outbound only)" .-> CS
    B -. "network map (outbound only)" .-> CS
    C -. "network map (outbound only)" .-> CS
```

Two consequences you should be able to derive yourself:

- **Every device dials *out* to the control server.** Nothing dials *in*. That's why no port forwarding is needed — not even for Tailscale itself.
- **The control server never carries your traffic** (unless a relay is involved, and even then it only forwards ciphertext). It hands out maps and gets out of the way.

---

## Step 4: Process Restoration

### Lifecycle: from "install" to "two devices talk"

```mermaid
sequenceDiagram
    autonumber
    participant N as New node
    participant CS as Coordination server
    participant P as Existing peer
    participant D as DERP relay

    N->>N: install client; generate private/public keypair (private never leaves)
    N->>CS: login (SSO / OIDC) + publish public key, hostname, candidate endpoints
    CS->>CS: authenticate identity, assign 100.x address, apply tags/policy
    CS-->>N: network map (public keys, addresses, allowed peers, DERP map)
    N->>N: configure local WireGuard instance with peer public keys
    N->>CS: STUN-style probe: "what address/port do you see me as?"
    P->>CS: same probe
    CS-->>N: here are P's candidate endpoints
    CS-->>P: here are N's candidate endpoints
    N->>P: hole-punch attempts (UDP, multiple candidate pairs, in parallel)
    alt direct path succeeds
        N<-->P: direct WireGuard tunnel (mesh link established)
    else all candidates fail (e.g. symmetric NAT / CGNAT)
        N->>D: connect via DERP (HTTPS 443, encrypted payload)
        D->>P: forward ciphertext
        N<-->P: relayed WireGuard session (slower, still end-to-end encrypted)
    end
    Note over N,P: connection persists; if the underlay IP changes (Wi-Fi → 4G)<br/>the node re-announces and re-negotiates — "roaming"
```

### Key steps, inputs, outputs

| Step | Input | Output | Judgement / condition |
|---|---|---|---|
| 1. Key generation | randomness | node keypair | **Private key stays local, always** |
| 2. Login / enrolment | SSO identity or pre-auth key | node admitted, tagged | Key expiry (default ~180 days) — tagged nodes usually exempt |
| 3. Address assignment | tailnet config | stable `100.x.y.z` + MagicDNS name | Address is stable across networks; identity, not location |
| 4. Map download | tailnet state | peer list, allowed peers, DERP map | **Filtered by policy** — a node only learns about peers it may reach |
| 5. Endpoint discovery | STUN probes, local interface scan, UPnP/PCP/NAT-PMP | candidate endpoint list | Multiple candidates, NAT behaviour dependent |
| 6. Path selection | candidate pairs on both sides | direct link or DERP | Tries hard for direct; falls back automatically |
| 7. Steady state | WireGuard keepalives | encrypted session | Re-negotiates on roaming; no user action |
| 8. Teardown / rotation | logout, expiry, key rotation | node removed / re-keyed | Expired keys are the #1 silent "why did it stop working" |

### Critical nodes and risk points

| Risk point | What happens | How it presents |
|---|---|---|
| **Authentication / SSO issuer down** | New devices cannot join; existing sessions continue | "Can't log in", old links still fine |
| **Control server unreachable** | Existing peer connections survive; you can't learn *new* peers or receive policy updates | "It worked yesterday, new device won't connect" |
| **Symmetric NAT / CGNAT** | No direct path → everything goes through DERP | High latency (often 100–500 ms), low throughput, but functional |
| **Expired node key** | Device silently drops out of the tailnet | "It's online but not reachable" — check `tailscale status` |
| **ACL mistake** | Nodes see each other but packets are dropped | Connected, ping fails, no useful error — check the policy file |
| **DNS / MagicDNS off** | Names don't resolve; IPs still work | "`ping mate9` fails but `ping 100.x.y.z` works" |
| **Control-plane ≠ official Tailscale** (e.g. Headscale) | Data plane fine, **but vendor APIs are missing** — notably the Cert API behind `tailscale cert` | `tailscale cert` fails even though everything else works |

---

> ---
> ⏸️ **Checkpoint 2** — Stop. Answer in chat:
>
> 1. Name the 6 core components and say, for each, one sentence on what it does.
> 2. Walk through what happens, in order, from "I just installed Tailscale on a new phone" to "I can `ssh` into my home server".
> 3. **Derive, don't recall:** why does Tailscale need no port forwarding on the router? (Hint: which direction do connections go?)
> 4. Name **two** risk points and what symptom each produces.
>
> **Pass criteria:** you explicitly distinguish control plane from data plane, and you explain the *outbound-only* nature of the control connection.
> ---

---

# Phase 3: Establish Association Network

## Step 5: Analogical Transfer

Go back to the PBX analogy and stretch it across the whole structure — this is where analogies earn their keep:

| Structural element (Phase 2) | PBX reading | What the analogy adds to your understanding |
|---|---|---|
| Node keys, private key never leaves | Your voice + your ID badge, not a shared password | Explains why the "front desk" can't impersonate you later: it never held your secret |
| Network map, filtered by policy | Front desk only tells you the extensions you're *allowed* to call | Explains why "connected to the tailnet" ≠ "can reach everything" |
| Direct path vs DERP | Direct extension line vs switchboard relay | Explains the latency cliff: the relay is not a bug, it's the safety net |
| Roaming (Wi-Fi → 4G) | Same extension number, different desk phone | Explains why the 100.x address never changes |
| Exit node | "Route all my calls through the head office switchboard" | It's an egress *policy*, not a security boundary you should over-trust |
| Subnet router | One employee with a company car who can drive to the warehouse that has no phone line | Reaches devices that don't run Tailscale at all |
| `tailscale cert` | Head office's official letterhead for your extension number | Requires the official front desk — a franchised front desk can't issue it |
| MagicDNS | Speed-dial names instead of memorizing 8021 | Pure convenience layer; if it breaks, raw numbers still work |

**Where the extension of the analogy breaks:** the PBX has a human operator who can listen. Tailscale's relay forwards ciphertext it cannot decrypt, and the directory hands out *public* keys only. If you find yourself thinking "Tailscale can see my traffic", the analogy has failed you — go back to Phase 2's private-key fact.

---

## Step 6: Contrastive Distinction

Five things Tailscale is constantly confused with:

| Dimension | **Tailscale** | **Raw WireGuard** | **Traditional VPN (OpenVPN / IPsec)** | **ZeroTier** | **ngrok / frp / Cloudflare Tunnel** |
|---|---|---|---|---|---|
| **Essence** | Identity-driven L3 overlay mesh + coordination | A crypto + tunnel primitive (a kernel module/protocol) | Client-server encrypted tunnel, hub-and-spoke | L2-ish virtual Ethernet network, custom protocol | Reverse tunnel that publishes a port |
| **Encryption** | WireGuard (unmodified) | NoiseIK-based, state of the art | TLS or IPsec | Proprietary crypto | TLS to the edge, then anything |
| **Topology** | Full mesh, peer-to-peer when possible | Whatever *you* build; it's just a link | Hub-and-spoke | Mesh / bridged | Star: your machine → provider edge → public |
| **Who can reach you** | Only tailnet members (and only per policy) | Only the peers you configure | Only VPN clients, by subnet rules | Only network members | **The entire public Internet** |
| **Config cost** | Login + (optionally) one policy file | Keys, endpoints, `AllowedIPs`, NAT, routing, keepalive — per peer, manually | PKI, CA, certs/PSKs, client profiles, server routes, firewall | Network ID + membership, central controller | One command/one config, but per service |
| **NAT traversal** | Automatic (hole-punching + DERP fallback) | **None.** You need a reachable endpoint or port forward | Needs a public server IP | Automatic | Not needed (outbound only) |
| **Failure mode** | Falls back to relay; slow but works | Silent black hole, no path | "VPN connects but nothing routes" | Controller down → membership frozen | URL is public; auth is on you |
| **Best fit** | Private access to your own fleet, homelab, remote dev | Performance-critical fixed links; building your own overlay | Corporate remote access with existing PKI | LAN-like gaming / broadcast / multicast needs | Demos, webhooks, sharing with non-members |

### The two distinctions most people get wrong

**1. Tailscale vs WireGuard — "product vs primitive".**
WireGuard is a *link*: it encrypts packets between two known endpoints. It deliberately has no discovery, no key distribution, no NAT traversal, no policy. Tailscale is the *missing 90%* around it: who are the endpoints, how do they find each other, who is allowed, how do keys rotate. Ray of insight: **WireGuard gives you a tunnel; Tailscale gives you a network.**

**2. Tailscale vs ngrok/frp — "private network vs public doorway".**
ngrok opens your front door to the street and puts a token on the doorknob. Tailscale gives every device a private extension inside the building and never opens the door. If your requirement is "a stranger must fetch a webhook from my laptop", a tunnel is the right tool. If it's "my phone must reach my home server whenever I want, for years", a private mesh is the right tool.

**3. Tailscale vs Headscale — "vendor vs same product, different front desk".**
Headscale is an open-source, self-hosted implementation of *the coordination server only*. You still install the **official Tailscale clients** and point them at your server (`tailscale up --login-server ...`). What you lose: vendor-only APIs and services (notably the Cert API that powers `tailscale cert`), the managed DERP network's convenience, and the polish/paid features. That is precisely the wall hit in this repo's `tailscale-https.md` investigation.

---

> ---
> ⏸️ **Checkpoint 3** — Stop. Answer in chat:
>
> A colleague says: *"Tailscale is just WireGuard with a nice UI, and anyway it's basically ngrok."*
>
> Correct them in 5 sentences max. You must (a) fix the WireGuard framing, (b) fix the ngrok framing, (c) say what the *actual* invention is, and (d) name the one scenario where ngrok would genuinely be the better choice.
>
> **Pass criteria:** you use the words "identity / policy" and "public doorway vs private network" or equivalent, and your ngrok concession is a real one (not a strawman).
> ---

---

# Phase 4: Validation and Deepening

## Step 7: Case Analysis

### Case A — Successful application: the no-public-IP home server

**Situation.** A home server sits behind a carrier CGNAT connection: no real public IPv4, no port forwarding, and the ISP won't sell a static IP. The owner wants SSH and an internal web app from a phone on 4G, plus access from a work laptop.

**How it was applied.** Install the client on server, phone, laptop. Log all three into one tailnet. Use MagicDNS names (`ssh homeserver`) instead of IPs. Add one exit-node later for hostile Wi-Fi.

**Why it worked.** Every requirement mapped onto a native Tailscale property: no public IP needed (all connections are outbound), no ports opened (nothing is dialable from the Internet), stable naming (MagicDNS), roaming (phone switches Wi-Fi ↔ 4G without reconfiguration).

**What went right structurally.** Nothing was configured at the router. The mental model "identity, not location" was correct, so the design didn't fight the tool.

**Result.** Zero inbound attack surface; the only maintenance task is watching node key expiry and the occasional DERP-relayed path.

---

### Case B — Failed / degraded application: the relay trap

**Situation.** A small team uses Tailscale to move large media files (multi-GB) between two offices. It "works" but transfers crawl at a fraction of the link speed and latency is 300 ms+.

**What went wrong.** Both sites are behind symmetric/CGNAT-style NAT. Hole punching fails permanently, so **every byte goes through DERP**. DERP relays are designed for correctness and reachability, not throughput — they are TCP-over-HTTPS multiplexed relays and are explicitly intended as a fallback.

**Why the team misread it.** "Tailscale is a mesh, therefore my traffic is peer-to-peer" is only true *when a direct path exists*. The tool doesn't lie; it reports `relay` in `tailscale status` / `tailscale ping`, which nobody looked at.

**Diagnosis procedure they should have used.** `tailscale netcheck` (NAT type, UDP blocked?), then `tailscale ping <peer>` (does it upgrade to direct?), then consider fixes: enable UPnP/PCP, allow outbound UDP, run a dedicated/self-hosted DERP node closer to both sites, or accept a subnet-router design change.

**Result.** Lesson: **Tailscale guarantees reachability, not performance.** Always verify *which path* is in use.

---

### Case C — Controversial application: "we'll just self-host the control plane"

**Situation.** An organisation likes the mesh but refuses to let device identity and policy live in a vendor's cloud, so it deploys **Headscale** and points official clients at it.

**The upside that's real.** The data plane is identical, the clients are the same open-source binaries, per-user cost goes to zero, and control-plane data stays on-prem.

**The part that bites — and this is exactly this repo's case.** `tailscale-https.md` in this workspace documents a machine pointed at a **non-official control plane** (`ControlURL = https://intra.mcpcc.cc`, MagicDNS placeholder `example.com`). Everything about "the mesh" looks fine, but:

- There is no `<tailnet>.ts.net` domain, so `tailscale cert` has nothing to request a certificate for.
- Self-hosted/franchised control planes generally **do not implement the Cert API** that `tailscale cert` relies on.

**Why this is "controversial" rather than simply "failed".** The team made a *reasonable* architectural choice (data sovereignty, cost) and then assumed a **vendor-specific capability** was part of the protocol. It isn't. Certificate issuance is a product feature of the commercial control plane, not a property of WireGuard or of the tailnet concept.

**Correct mental split.** Ask two separate questions:

1. *Do I need a mesh?* → Tailscale/Headscale answer this.
2. *Do I need vendor-issued trusted TLS for `*.ts.net`?* → Only the official control plane answers this. Otherwise: your own domain + ACME DNS-01 (e.g. Caddy + Cloudflare), or an internal CA you actually install on the clients.

**Result.** It became a valuable counter-example: **the control plane is a product surface with a feature set, not an interchangeable protocol endpoint.** Migrating control planes can silently remove capabilities even though the data plane keeps working.

---

### Best practices

1. **Verify the path, not just the connection.** `tailscale status`, `tailscale ping`, `tailscale netcheck` — know whether you're `direct` or `relay`.
2. **Use tags for machines, identities for people.** Servers should be `tag:`-ged resources with key expiry disabled; humans log in with SSO.
3. **Write the policy file early**, even if it's permissive at first. The default "no policy = allow all" is a silent flat network.
4. **Prefer MagicDNS names over hard-coded `100.x` IPs** in configs and docs — names survive re-registration; raw IPs mostly do too, but names are self-documenting.
5. **Treat node key expiry as a maintenance item.** Silent expiry is the most common "it broke by itself".
6. **Keep the control plane and data plane conceptually separate** when you plan capacity, outages, and cost — they fail independently.
7. **If you need trusted TLS, decide the certificate authority *before* choosing the control plane.**

### Common pitfalls

| Pitfall | Symptom | Root cause |
|---|---|---|
| Assuming mesh ⇒ direct | Slow transfers, high ping | Symmetric NAT → DERP relay silently in use |
| Assuming "connected" ⇒ "allowed" | Ping works one way, service unreachable | ACL/grants, not connectivity |
| Forgetting key expiry | Device vanishes from tailnet after months | Default node key expiry |
| Self-hosting the control plane, then expecting `ts.net` certs | `tailscale cert` fails | Cert API is a vendor feature |
| Using Funnel casually | Service is suddenly on the public Internet | Funnel is *designed* to be public — opposite of the default posture |
| Confusing exit node with security | "We route through the exit node so we're safe" | Exit node changes egress, it isn't a firewall or a trust boundary |
| Ignoring subnet-router IP collisions | Some destinations unreachable | Overlapping `192.168.x.x` ranges; needs IP-space collision handling |

---

> ---
> ⏸️ **Checkpoint 4** — Stop. Answer in chat:
>
> 1. What is the **single most common** mistake people make with Tailscale, and *why* does the tool's design make that mistake easy to make (i.e. what does the tool quietly do for you that hides the problem)?
> 2. In the Headscale/Cert case, which layer failed — control plane protocol, data plane, or a vendor product feature? Justify in one sentence.
>
> **Pass criteria:** you identify "assuming mesh = direct/peer-to-peer" (or the ACL/connected confusion) *and* explain that the failure was silent, plus you correctly place the cert failure in the *vendor feature* layer rather than the protocol.
> ---

## Step 8: Feynman Gate

> ---
> 🔒 **Feynman Gate** — You must pass this before Phase 5. Do not skip. Practicing on a broken model cements the error.
>
> **Scenario.** Your family wants to reach the services on the home server (Mate 9, port 8082 storage app, 8081 calendar, 8080 monitor) from phones when they're out of the house. Today it's only reachable on `192.168.123.33` inside the home Wi-Fi. Someone suggests "install Tailscale on everything". A second person says "let's just forward a port on the router". A third says "put it behind Cloudflare Tunnel".
>
> Advise them. Your answer must cover:
>
> 1. **What it is / why needed** — in plain language, for a non-technical family member (Phase 1).
> 2. **How it would work here** — concrete: what gets installed where, what address/name the phones would use, what happens when the phone leaves home Wi-Fi, and what happens if a phone is offline or keys expire (Phase 2).
> 3. **What it is NOT / alternatives** — why the port-forward suggestion and the Cloudflare Tunnel suggestion are *different categories* of solution, and when each would be correct (Phase 3).
> 4. **What could go wrong** — at least two concrete failure modes with their symptoms, drawn from real cases (Phase 4).
>
> **Evaluation criteria:**
> - **Accuracy** — no factually wrong claims (e.g. don't claim Tailscale encrypts with something other than WireGuard, or that DERP can read traffic).
> - **Structural correctness** — control plane vs data plane used correctly; outbound-only explained.
> - **Boundary drawing** — Tailscale vs tunnel vs port-forward correctly categorised, not ranked by vibes.
> - **Pitfall awareness** — symptoms are symptom-shaped ("slow and 300 ms", "connected but ping fails"), not vague.
>
> Send your answer in chat. If gaps are found, revisit the named phase and retry with a different scenario.
> ---

---

# Phase 5: Applied Practice

> Declarative knowledge ("I know what Tailscale is") is fragile. These exercises build procedural knowledge ("I can operate and diagnose it"). Each is completable in one sitting. Do them in order — the first is tightly scaffolded, the last is open-ended.

### Exercise 1 — 🔧 Build: prove the mesh is real, and find out which path you're on

**Goal.** Establish a two-node mesh and *observe* the difference between a direct path and a relayed one.

**Steps.**

1. Create/ log into a **personal** tailnet (official control plane) on your Mac. Record the tailnet DNS name — it should end in `.ts.net`.
2. Join a second device (phone is easiest; Mate 9 via the Android app or Termux if you go that route).
3. On the Mac:
   - `tailscale status` → note both nodes and the left-hand column (`direct` / `relay "xxx"` / `idle`).
   - `tailscale ping <peer-name>` → note whether it reports a **direct** path immediately or after a few attempts, or **via DERP**.
   - `tailscale netcheck` → note your NAT type, whether UDP is blocked, and the nearest DERP latency.
   - `tailscale status --json | jq '.Peer[] | {HostName, Relay, CurAddr}'` → machine-readable proof of path.
4. Now change conditions and re-observe: put the phone on 4G (off Wi-Fi), then back. Re-run `tailscale ping`. Watch the address change while the *name* stays the same.
5. Against a real service on the second node, do a throughput sanity check (e.g. `scp` a 200 MB file, or `curl -o /dev/null` a big file) and correlate the speed with what step 3 said about the path.

**Feedback loop.** The tool tells you the answer: `direct` vs `relay`, and the throughput numbers will differ by an order of magnitude if you're relayed.

**What correct looks like.** You can state, for each observation: which node, which path, and *why* (NAT type, UDP reachability). You can show the before/after of a Wi-Fi→4G roaming event with an unchanged tailnet name.

**Common mistakes to watch for.**
- Reading only "connected" from the GUI and assuming everything is optimal. ← the Case B pitfall.
- Testing throughput over DERP and concluding "Tailscale is slow" rather than "my NAT type forced a relay".
- Confusing `tailscale ping` (WireGuard-level, tests the tunnel) with ICMP `ping` (tests end-to-end host reachability). If WireGuard ping works but ICMP doesn't, the problem is on the *host*, not the network.

---

### Exercise 2 — 🔍 Deconstruct: explain this repo's certificate failure with the two-plane lens

**Goal.** Use the Phase 2 structure to explain a real, documented failure — the one in [tailscale-https.md](file:///Users/jax/Dev/mate_9_server/tailscale-https.md).

**Steps.** Read §1, §2, and §2.1–§2.2 of that file. Then produce a short written breakdown:

1. Draw (text or Mermaid) the intended architecture: which node terminates TLS, which node issues the cert, which node is the client, and where the control plane sits.
2. For the *actual* observed state, mark each component from Step 3 as ✅ working / ❌ missing / ⚠️ unknown. Be honest about "unknown" — e.g. is the data plane actually reachable at all, or was it never tested?
3. Identify **the exact layer** at which the plan fails: is it (a) WireGuard/data plane, (b) control-plane protocol (key exchange, address assignment), or (c) a **vendor product feature** (Cert API / `*.ts.net` names)?
4. Rewrite the plan so that it separates two independent goals: *"reachable from devices"* and *"trusted HTTPS"*. For each goal, list which control-plane choice is required.
5. Name the cheapest experiment that would have revealed the failure in 2 minutes instead of after a full implementation attempt.

**Feedback loop.** Your step-3 answer is either right or wrong and it is verifiable: the file itself states that no `*.ts.net` domain exists and that the control plane is Headscale-like. If your diagram shows a cert being requested from a domain that doesn't exist, the deconstruction failed.

**What correct looks like.** You conclude: data plane is *conceptually* fine and may work; the failure is in **vendor-specific certificate issuance**, which is not part of the protocol; therefore the fix is either (route 1) use the official control plane, or (route 2) obtain the cert from a *different* authority entirely (own domain + DNS-01), decoupling "mesh" from "TLS".

**Common mistakes to watch for.**
- Concluding "Tailscale can't do HTTPS" (wrong — Tailscale Inc.'s control plane absolutely can).
- Concluding "Headscale is broken" (wrong — it just doesn't implement a commercial API).
- Skipping step 5, which is the whole point: **what's the cheapest check that would have caught this earlier?** (`tailscale status --json | jq '.Self.DNSName'` and `tailscale cert --help` would have done it in one command.)

---

### Exercise 3 — 🎲 Simulate: choose the architecture under real constraints

**Goal.** Make a decision the way an engineer would, then check it against the constraint set.

**Constraints (fixed, do not relax them).**

| # | Constraint |
|---|---|
| 1 | Home server = **unrooted Android 9 in Termux**; cannot bind ports < 1024, cannot add kernel modules, no root VPN |
| 2 | Home connection may be behind **CGNAT** (no guaranteed public IP, no port forwarding) |
| 3 | Clients = iOS + Android phones, used by non-technical family members |
| 4 | The certificate presented **must be trusted by mobile OSes out of the box** (NFC-triggered links must not show a warning) |
| 5 | **Fewest moving parts** — you are the only maintainer |
| 6 | Nothing may depend on a **company/internal** network you don't own |

**Candidate designs (pick one, or a hybrid, and defend it).**

- **A.** Official personal tailnet + Android Tailscale app on the server + MagicDNS names, accessed as `http://mate9.<tailnet>.ts.net:8082` (no TLS termination on the server; HTTPS not solved).
- **B.** Official personal tailnet + `tailscale cert` issued on a Mac and copied to the server + Caddy terminating TLS on a high port (`:8443`).
- **C.** Own domain (e.g. `home.example.com`) + Caddy on the server with a **DNS-01 ACME** challenge via the DNS provider's API — no Tailscale at all.
- **D.** Cloudflare Tunnel from the server to the edge, public hostname, Cloudflare-terminated TLS.
- **E.** Self-hosted Headscale + mesh, certs handled some other way.

**Steps.**

1. Score each candidate against constraints 1–6. Mark violations explicitly (a candidate that violates a constraint is *out*, regardless of how nice it is).
2. Write the 3-sentence justification for your winner, naming which constraint drove the decision.
3. State the **failure mode** of your winner and the monitoring/symptom that would reveal it.
4. Then answer: **what single new requirement would flip your choice?** (e.g. "must be reachable by people outside the family", "must survive the server's ISP changing the IP", "zero cloud dependency".)

**Feedback loop.** Self-check against the rubric below; the AI will also score your answer in chat.

**Evaluation rubric.**

| Dimension | Passing answer |
|---|---|
| Constraint discipline | Every rejected option is rejected for a *named* constraint violation, not taste |
| Layer separation | Does not confuse "mesh membership" with "TLS trust"; if it picks B or C, it says who signs and who serves |
| Constraint 4 handling | Recognises that "trusted by mobile OS" forces a **public CA** (Let's Encrypt via a real domain) — self-signed is disqualified by definition |
| Failure awareness | Names a concrete symptom (e.g. "cert renewal stops → phones show expired cert"; "Mac offline 30 days → renewal misses") |
| Reversibility | Correctly identifies which requirement flips the decision |

**What correct looks like (one defensible answer — not the only one).** A hybrid: **C or B for trust, plus mesh only if remote reachability is wanted.** Constraint 4 disqualifies A (no TLS) and E-as-drawn (no public CA story). Constraint 6 disqualifies pointing clients at an internal control plane. Constraint 1 pushes TLS termination onto Caddy at a high port regardless of path. Constraint 3 penalises anything requiring per-client setup beyond "install app, scan/click link". Constraint 5 usually decides between B and C: C removes an entire dependency (Tailscale) but adds a DNS API token; B removes the DNS token burden but adds "a Mac must stay in the loop for renewals" — which is itself a failure mode.

**Common mistakes to watch for.**
- Picking B while the server is on CGNAT **and** the phones are outside the home network, without noting that `tailscale cert` needs a device already in the tailnet — fine, but the *renewal* device must also stay in it.
- Treating "Cloudflare Tunnel" as automatically safe because "Cloudflare handles TLS" — it's public by default (see Phase 4's Funnel pitfall, same category of error).
- Forgetting constraint 1: proposing `:443` on the Android device.

---

# Phase 6: Integration Test

> ---
> ⏸️ **Integration Test** — Final capstone. This is not a quiz; it's a synthesis.
>
> You are consulting for a small business (12 people, 30 devices) that currently reaches its on-prem NAS and internal wiki by **port-forwarding 443 on the office router**. They've had two break-ins from scanned exposed services. Someone proposes "rip out the port forwards and install Tailscale on everything", and someone else says "we already pay for Cloudflare, just use Tunnel". The owner asks you: *"Which one, and what's the catch?"*
>
> Answer all five:
>
> 1. **What it is / why they need it** — pitch Tailscale to a non-technical owner in under 80 words, including what changes for the 443 exposure.
> 2. **How it would work in their context** — devices, control plane, who can reach what, what happens on a laptop going from office Wi-Fi to a café, and what the admin must maintain over a year (be specific: which settings decay?).
> 3. **Alternatives and their boundaries** — position Tailscale vs Cloudflare Tunnel vs keeping port forwards. Say which of their two problems (exposure vs access) each one actually solves, and where each fails.
> 4. **What could go wrong** — three failure modes with concrete symptoms: one network-path, one policy/identity, one operational/maintenance.
> 5. **Your first practical step** — the smallest reversible action that reduces risk *this week*, before any migration.
>
> **Evaluation criteria.**
> - **Accuracy** — WireGuard, 100.64.0.0/10, DERP-as-fallback, outbound-only control channel: all stated correctly if used.
> - **Integration** — you connect Phase 1 (why) → Phase 2 (structure) → Phase 3 (boundaries) → Phase 4 (pitfalls) into one argument rather than listing four separate facts.
> - **Practicality** — step 5 is something a real admin can do in an afternoon, and it's reversible.
> - **Nuance** — you name at least one thing Tailscale does **not** fix (e.g. application-level authn/authz inside the wiki, or performance on relayed links), and one cost/operational trade-off.
>
> Send your answer in chat. This is the last gate — it's graded, and the Progress table will be updated.
> ---

---

## Quick reference card

```text
Install        : official client on each device; log in (SSO) → node joins the tailnet
Address        : 100.64.0.0/10 (CGNAT space), stable across networks
Names          : <node>.<tailnet>.ts.net  (MagicDNS, resolver 100.100.100.100)
Encryption     : WireGuard, end-to-end; private keys never leave the node
Control plane  : coordination server — auth, public keys, network map, policy, DERP map
Data plane     : direct peer-to-peer holes, DERP/peer relay only as fallback
Diagnose       : tailscale status | tailscale ping <peer> | tailscale netcheck
Policy         : tailnet policy file (ACL / grants); no file ⇒ allow all
Resources      : tagged nodes — key expiry disabled, no interactive login
Extensions     : subnet router · exit node · Taildrop · Serve / Funnel · SSH · Tailnet Lock
Certificates   : tailscale cert (official control plane only; requires MagicDNS + HTTPS enabled;
                 names are published in public Certificate Transparency logs)
Self-hosted    : Headscale replaces the control server ONLY; official clients still used;
                 vendor-only APIs (Cert API) are NOT available
Free plan      : Personal — up to 6 users, unlimited user devices, 50 tagged resources,
                 non-commercial (verify current numbers on the pricing page)
```

---

## References

- [Tailscale: How it works (official blog)](https://tailscale.com/blog/how-tailscale-works) — key exchange, private key locality, network map, NAT traversal
- [Control and data planes · Tailscale Docs](https://tailscale.com/kb/1508/control-data-planes) — the authoritative control-plane/data-plane split
- [Connection types · Tailscale Docs](https://tailscale.com/docs/reference/connection-types) — direct vs DERP-relayed vs peer-relayed
- [What is a tailnet? · Tailscale Docs](https://tailscale.com/docs/concepts/tailnet.md) — tailnet definition and boundaries
- [Enabling HTTPS · Tailscale Docs](https://tailscale.com/kb/1153/enabling-https) — MagicDNS requirement, HTTPS cert toggle, `tailscale cert` (Let's Encrypt), public CT ledger acknowledgement
- [Tailscale quickstart · Docs](https://tailscale.com/kb/1017/install) — MagicDNS default, access-control policy file, ACL/grant model
- [Tailscale features](https://tailscale.com/features) — WireGuard end-to-end encryption, exit nodes, HA subnet routers, IP-space collision resolution
- [Tailscale CLI reference](https://tailscale.com/docs/reference/tailscale-cli) — `up/down/status/cert`, `dns` subcommand
- [Tailscale pricing](https://tailscale.com/pricing) — Personal plan: free forever, 6 users, unlimited user devices
- [Tailscale changelog — new pricing and packaging](https://tailscale.com/changelog) — seat-based billing; unlimited user devices on all plans
- [Tailscale: what it is and how its mesh VPN works · SSD Nodes](https://www.ssdnodes.com/learn/what-is-tailscale) — 100.64.0.0/10 CGNAT range, network map contents, relay fallback
- [Is Tailscale Free? Personal Plan Limits Explained (2026)](https://www.lilachbullock.com/is-tailscale-free/) — 2026 free-tier limits cross-check
- [Headscale vs Tailscale: Run Your Own Control Server and DERP Relay · DEV](https://dev.to/nexonhost/headscale-vs-tailscale-run-your-own-control-server-and-derp-relay-c7p) — what Headscale replaces and what it does not (clients, relays, vendor APIs)
- [Headscale self-hosting guide · serverside.com](https://serverside.com/blog/self-hosting-headscale) — `--login-server` client pointing, control-plane ownership trade-offs
- [Tailscale vs ZeroTier vs tunnel tools (comparison, Chinese)](https://juejin.cn/post/7719459803617984522) — L3 vs L2, private network vs public tunnel framing
- Workspace context: [tailscale-https.md](file:///Users/jax/Dev/mate_9_server/tailscale-https.md) — the real Mate 9 / `intra.mcpcc.cc` case used in Phase 4 and Exercise 2

### Unresolved conflicts / caveats found during research

1. **Relay latency figures vary wildly by measurement** (one hands-on comparison reported ~100 ms median on a competing product vs ~500 ms on Tailscale over relay). This is *NAT-path- and region-dependent*, not a product constant. Treat any single relay-latency number as anecdotal — measure with `tailscale netcheck` in your own network.
2. **Free-tier numbers drift.** Sources dated late 2026 agree on "6 users / unlimited user devices / 50 tagged resources", but Tailscale has repackaged plans before (seat-based billing landed during 2025). Always re-check the pricing page before making a plan decision.
3. **Headscale feature parity is not guaranteed and changes release to release.** Community reports consistently confirm the Cert API gap, but DERP-map handling and newer policy features move quickly; verify against the current Headscale release notes rather than a blog post.
4. **`tailscale cert` publishes names publicly.** `*.ts.net` names end up in Certificate Transparency logs. That is an intended design choice of the official product, not a vulnerability — but it means hostnames are enumerable, so don't encode secrets in device names.
