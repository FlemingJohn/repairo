# Kipps.AI – Bugs and Documentation Issues Found

Collected while building Repairo for the Kipps.AI Agentic AI Hackathon, Season 2.
Report to: tech@kipps.ai (Rule 8: genuine bugs and security issues earn extra points).

Status key:
- **Confirmed in source**: seen directly in public code or docs.
- **To verify**: reproduce in our own account before reporting.
- **Reported**: email sent (add the date).

## Re-test on 16 Dec 2026 (with our Developer API key)

| # | Issue | Result today | Kind |
|---|---|---|---|
| 1 | n8n node sends template parameters empty | Still in the code (npm 1.1.0 = GitHub) | Bug |
| 2 | n8n node reads `agent_uuid` but has no field for it | Still in the code | Bug |
| 3 | n8n credential has no Base URL field, README documents one | Still in the code and README | Bug |
| 4 | Documented API host does not respond | **Fixed by Kipps**: docs now use `backend.kipps.ai` and `GET /test/` works (200 with key, 401 without) | Was a docs bug |
| 5 | Docs contradict themselves on API key count | Still in the docs | Docs bug |
| 6 | Docs mention an API reference that is not linked | Still not linked; the reference exists at `/api/docs/` | Docs gap |
| 7 | n8n.io listing version | Not re-checked (listing not reachable from the API) | Listing data |
| 8 | Speech-to-text provider docs conflict | Not re-checked | Docs bug |
| 9 | Industry page in llms.txt returns 404 | Still 404 (both URLs) | Broken link |
| 10 | "Coming soon" note for a documented node | Not re-checked | Docs bug |
| 11 | Stale buttons on the hackathon page | Not re-checked | Site content |
| 12 | Valid API key gets "credentials were not provided" | Still 401 on agent and Knowledge Base, 403 on `/integrations/whatsapp/`, reading templates 200 | Design choice; the misleading message and the FAQ claim are the bug |
| S1 | Shared workflow templates carry another company's webhook secrets, phone numbers and campaign IDs | Still exposed: 2 templates from another organization, 6 nodes with a webhook secret, 3 with a phone number, 6 with a campaign ID (values not printed or used) | Security bug |
| S2 | API schema and docs public | Still public | Likely intended (information only) |
| S3 | Integration endpoint returns the raw Meta access token | Still returned, with the webhook token and OAuth code | Security weakness |

---

## 1. n8n node sends WhatsApp templates with empty parameters

- **Status:** Confirmed in source on 13 Dec 2026, and the published npm package (1.1.0) is the same version as GitHub master, so the bug ships to users. Runtime test pending (needs a WhatsApp agent and an approved template).
- **Component:** n8n node `n8n-nodes-kipps` (GitHub `KIPPS-AI/n8n-nodes-kipps`, master), file `nodes/KippsAi/KippsAi.node.ts`
- **Evidence:** line 727 `// const mapped = this.getNodeParameter('mappedParameters', i) ...` is commented out; line 730 `const values: Record<string, unknown> = {};`; lines 751 and 758 read from that empty `values`.
- **Severity:** High. Every template message with variables goes out blank.

**What happens**
In WhatsApp mode, the line that reads the user's "Parameters" (`mappedParameters`, a resource mapper) is commented out, and the values are hard-coded as an empty object:

```ts
const values: Record<string, unknown> = {};
```

- NAMED templates send `{ "name": "<param>", "value": "" }` for every parameter.
- POSITIONAL templates send an empty `body` array.
- The "required fields are empty" check never fires, because `values` is always empty.

**Steps to reproduce**
1. Install the Kipps.AI node in n8n and add a Kipps.AI API credential.
2. Agent Type: WhatsApp. Pick an approved template that has body variables (e.g. `Hi {{1}}, your visit is at {{2}}`).
3. Fill in both parameters and execute the node.
4. Check the received WhatsApp message, or the request body sent to `POST /integrations/whatsapp-agent/send-template/`.

**Expected:** the parameters are filled with the entered values.
**Actual:** the parameters are empty. Meta may reject the message, or it arrives with blank values.

**Suggested fix:** restore reading `mappedParameters` (`this.getNodeParameter('mappedParameters', i)`) and map its `.value` into `values`.

**Our workaround:** call `POST https://backend.kipps.ai/integrations/whatsapp-agent/send-template/` directly from an n8n HTTP Request node.

---

## 2. n8n node reads `agent_uuid`, but the UI has no field for it

- **Status:** Confirmed in source
- **Component:** `KippsAi.node.ts`, WhatsApp mode, Additional Fields
- **Severity:** Low

The code reads `additionalFields.agent_uuid`, but the only Additional Field in the UI is `Conversation ID`, so `agent_uuid` can never be set.

**Evidence (13 Dec 2026):** line 773 `if (additionalFields.agent_uuid) requestBody.agent_uuid = ...`; the only option defined under Additional Fields is `conversation_id` (line 587).

**Suggested fix:** add an "Agent UUID" option to Additional Fields, or remove the dead read.

---

## 3. n8n credential has no Base URL field, though the README documents one

- **Status:** Confirmed in source
- **Component:** `credentials/KippsAiApi.credentials.ts`, README
- **Severity:** Low (affects local and self-hosted testing)

The README describes an optional "Base URL" (e.g. `http://host.docker.internal:8000`). The node calls `getBaseUrl()`, which uses `creds.baseUrl` with a default of `https://backend.kipps.ai`. But the credential class only defines `apiKey`, so the Base URL can't be set from the UI.

**Evidence (13 Dec 2026):** `KippsAiApi.credentials.ts` defines only `apiKey` (line 15), while its test request uses `$credentials.baseUrl` (line 37).

**Suggested fix:** add an optional `baseUrl` property to the credential class.

---

## 4. Documented API host does not respond; credential test endpoint missing

- **Status:** Reproduced on 13 Dec 2026 with a valid Developer API key. **Fixed by 16 Dec 2026**: the docs now name `https://backend.kipps.ai` and `GET /test/` answers `{"message": "Credentials are valid."}`. Mention as already fixed, do not report as open.
- **Component:** Developer API docs vs the n8n node
- **Severity:** High (developers following the docs cannot connect)

| Source | Host | Credential check |
|---|---|---|
| Developer API docs | `https://api.kipps.ai` | `GET /tenant/credential-test/` |
| n8n node | `https://backend.kipps.ai` | `GET /kipps/agents/` |

**Steps to reproduce**
1. Create a Developer API key in the dashboard.
2. `GET https://api.kipps.ai/tenant/credential-test/` with header `Authorization: Api-Key <key>`
3. `GET https://backend.kipps.ai/tenant/credential-test/` with the same header.
4. `GET https://backend.kipps.ai/kipps/agents/` with the same header.

**Actual**
- Step 2: no connection (curl HTTP 000, host does not respond).
- Step 3: HTTP 404.
- Step 4: HTTP 200 (the key works). With a wrong key: HTTP 401.

**Expected:** the documented host and credential test endpoint return `{"message": "Credentials are valid."}`.

**Ask:** update the docs to the working host (`backend.kipps.ai`) and endpoint, or restore `api.kipps.ai`.

---

## 5. Developer API docs contradict themselves on API key count

- **Status:** Confirmed in docs
- **Component:** https://docs.kipps.ai/developer-api
- **Severity:** Low

- "Managing Your Keys" says: multiple keys can be active at the same time.
- The FAQ says: only one Developer API Key can be active per account.

---

## 6. Developer API docs mention an "API reference" that can't be found

- **Status:** Confirmed in docs
- **Component:** https://docs.kipps.ai/developer-api
- **Severity:** Medium

The page says the key gives access to "managing agents, uploading contacts, triggering campaigns, and querying usage data" through endpoints "documented in the Kipps.AI API reference". No API reference page is linked or found in the docs navigation, and no contact or campaign endpoints are documented.

**Update (14 Dec 2026):** the reference does exist, at `https://backend.kipps.ai/api/docs/` (OpenAPI schema at `https://backend.kipps.ai/api/schema/`, 58 paths, including contacts, custom fields, tags, campaigns and voicebots). It is just not linked from the docs. It also does not list endpoints the official n8n node uses, such as `/integrations/whatsapp-agent/send-template/`.

**Ask:** link the API reference from the Developer API page and include the WhatsApp template endpoints.

---

## 7. n8n.io listing version does not match the repository

- **Status:** Confirmed
- **Severity:** Low

n8n.io lists the Kipps.AI node as version 1.0.1. GitHub `package.json` and the npm registry are both 1.1.0 (checked 13 Dec 2026), so the n8n.io listing is out of date.

---

## 8. Speech-to-text provider docs conflict

- **Status:** Confirmed in docs and site
- **Severity:** Medium (affects Indian-language voice notes)

- Marketing pages and `llms.txt` list Sarvam (Indian languages) as an STT/TTS option.
- The STT provider docs page lists only Deepgram, Google Speech-to-Text and Azure.
- For WhatsApp voice notes, the AI settings page says the agent's AI model (e.g. Gemini) transcribes directly, with no STT key needed. The introduction page says to configure an STT provider and key.

**Ask:** which path do WhatsApp voice notes actually use, and is Sarvam available?

---

## 9. Industry page listed in llms.txt returns 404

- **Status:** Reproduced on 13 Dec 2026 (both URLs return HTTP 404)
- **Severity:** Low (SEO and broken link)

`llms.txt` lists "Appliances & Manufacturing" at `/industries/appliances`. These all return 404:
- https://www.kipps.ai/industries/appliances
- https://www.kipps.ai/industry/appliances

---

## 10. Workflow Campaign docs say "coming soon" for a node that is documented

- **Status:** Confirmed in docs
- **Severity:** Low

The Workflow Campaign introduction lists the "Notify Team" group (WhatsApp notification) as "coming soon", but the WhatsApp notification node has its own page in the docs nav.

---

## 11. Hackathon page shows stale buttons

- **Status:** Seen on 10 Dec 2026 and still present on 13 Dec 2026 (3 buttons)
- **Severity:** Low

On https://www.kipps.ai/hackathon the CTA buttons read "Coming Soon (15 Nov)", both while registration was open and after it closed on 10 Dec.

---

## 12. API key rejected with a misleading 401 on agent, template and Knowledge Base endpoints

- **Status:** Found on 15 Dec 2026
- **Severity:** Low (developer experience, consistency)

The web app manages the WhatsApp agent, templates and Knowledge Base through endpoints that do not accept the organization API key. The error claims no credentials were sent, although a valid key was.

Steps to reproduce (valid key in `Authorization: Api-Key <key>`):

| Request | Response |
|---|---|
| `GET /integrations/whatsapp-agent/` | 401 "Authentication credentials were not provided." |
| `GET /knowledge-base/` | 401 same message |
| `POST /integrations/whatsapp-template-create/` with `{}` | 401 same message |
| `GET /integrations/template-library/?category=UTILITY` | 401 same message |
| `GET /integrations/whatsapp/` | 403 "User is not authenticated." |
| `GET /integrations/get-whatsapp-templates/` | 200 (reading templates works) |
| `GET /integrations/whatsapp-user/` | 200, including the raw Meta token (see S3) |

Expected:
- When a key is valid but not allowed, return 403 with a clear message, e.g. "API keys cannot be used for this endpoint".
- One rule for which endpoints accept API keys, documented in the API reference.
- The hackathon allows building "via API", so creating the WhatsApp agent, its functions and templates through the API would match that.

API keys have no scopes (`POST /tenant/api-key/` takes only a name), so a user cannot grant more access themselves.

**Root cause (confirmed 16 Dec 2026)**
The difference is which authenticator each endpoint registers. Sending the same request with different `Authorization` headers shows it:

| Endpoint | `Api-Key <key>` | `Bearer <any token>` |
|---|---|---|
| `POST /integrations/whatsapp-template-create/` | "Authentication credentials were not provided." (the Api-Key header is ignored) | "Given token not valid for any token type" (a JWT authenticator runs) |
| `GET /integrations/get-whatsapp-templates/` | 200 | also runs the JWT authenticator |

So the create, sync, agent and Knowledge Base endpoints accept **only** the dashboard JWT (session login), while the read endpoints accept **both** the API key and the JWT. Re-tested after connecting a WhatsApp agent: `whatsapp-template-create` and `whatsapp-templates-sync` still return 401 with the API key.

**Effect:** templates, Meta Flow forms, the WhatsApp agent and Knowledge Base uploads cannot be created through the Developer API; they require the dashboard. This contradicts the hackathon framing of building "via API".

The docs promise more than the key does. The FAQ on https://docs.kipps.ai/developer-api says the key "is account-level and grants full API access" and covers "all endpoints documented in the Kipps.AI API reference, including managing agents". In practice the WhatsApp agent endpoints reject it, and the page links to no API reference (the reference exists at `/api/docs/` but is not linked, see #6). The credential test on the same page, `GET https://backend.kipps.ai/test/`, works as documented.

---

## Security issues

### S1. Workflow templates expose a real campaign's webhook secrets, phone numbers and IDs

- **Status:** Found on 14 Dec 2026. The exposed values were **not used or tested**.
- **Component:** `GET https://backend.kipps.ai/campaign/workflow-templates/`
- **Severity:** Medium to High (security)

**What happens**
Any signed-in Kipps account (any organization's Developer API key) can read the shared workflow templates. The template nodes still contain data from the real campaign they were copied from:

| Exposed value | Count |
|---|---|
| `webhookSecret` | 6 |
| `phoneNumber` (Kipps calling number) | 3 |
| `campaignUuid` | 2 |
| `agentId`, `agentName`, `integrationId` | in each node |

**Steps to reproduce**
1. Create a Developer API key in any Kipps account.
2. `GET https://backend.kipps.ai/campaign/workflow-templates/` with header `Authorization: Api-Key <key>`.
3. Look at `workflow_data.nodes[].data` in each template.

**Possible impact (not tested)**
The schema has inbound webhook endpoints of the form `/campaign/webhook/{campaign_uuid}/{node_id}/inbound/`. If a campaign UUID and its webhook secret are enough to call them, another tenant could push leads into that campaign and trigger outbound calls or messages billed to its owner.

**Webhook mechanism (re-tested 16 Dec 2026)**
- The inbound webhook `POST /campaign/webhook/{campaign_uuid}/{node_id}/inbound/` is authorised by the API key alone. Our own webhook returns 200 with a valid key and no per-node secret; without a key it returns 401; a random (non-existent) campaign UUID returns 404.
- Open question we did not test (it would need another tenant's real campaign UUID, which we will not use): does the webhook check that the key owns the campaign, or does any valid key work on any existing campaign? If any key works, then the campaign UUIDs leaked in this finding plus any free API key would let an outsider push leads into another company's campaign and trigger billed calls or messages. Please verify tenant ownership on this endpoint.

**Suggested fix**
- Strip `webhookSecret`, `campaignUuid`, `agentId`, `integrationId` and phone numbers from template `workflow_data` before serving it.
- Rotate the exposed webhook secrets.
- Enforce campaign ownership on the inbound webhook, not just a valid key.

**Without a key:** this endpoint correctly returns 401.

### S2. API schema and docs are public without authentication

- **Status:** Found on 14 Dec 2026
- **Severity:** Low (information disclosure)

`GET https://backend.kipps.ai/api/schema/` and `GET https://backend.kipps.ai/api/docs/` return 200 without any API key, listing every endpoint and request shape. This is often intended, but should be a deliberate choice.

### S3. WhatsApp integration endpoint returns the raw Meta access token

- **Status:** Found on 15 Dec 2026
- **Severity:** Medium (secret exposure)

`GET https://backend.kipps.ai/integrations/whatsapp-user/` with an organization API key returns, in plain text:
- `whatsapp_access_token`: the Meta WhatsApp Cloud API token for the connected number
- `whatsapp_webhook_token`: the webhook verify token
- `code`: the Meta OAuth code from Embedded Signup

Steps to reproduce:
1. Connect a WhatsApp number in Kipps (Integration → WhatsApp Business).
2. `curl -H "Authorization: Api-Key <key>" https://backend.kipps.ai/integrations/whatsapp-user/`
3. The response contains the three values above.

Impact: anyone who gets the Kipps API key (for example from an n8n or Zapier setup) also gets the Meta token. With it they can send WhatsApp messages as the business and read its WhatsApp Business account directly at Meta, outside Kipps, where Kipps can't log or limit it. A Kipps API key can be rotated in Kipps, but the Meta token stays valid.

Expected: secret fields are never returned by the API (write-only), or are masked, e.g. `"whatsapp_access_token": "EAAP…(hidden)"`.

Checked only on our own organization. The token was not used.

Checked and working correctly (13 Dec 2026):
- `GET https://backend.kipps.ai/kipps/agents/` without a key returns 401, and with a wrong key returns 401.
- `GET /integrations/get-whatsapp-templates/` with an agent ID that is not ours returns 404 "WhatsApp integration not found for the organization." (no data from another organization).

### S4. CORS reflects any origin with credentials

- **Status:** Found on 16 Dec 2026
- **Severity:** Medium (with a caveat below)

`GET` requests to `https://backend.kipps.ai` reflect an arbitrary `Origin` header and allow credentials.

Steps to reproduce:
```
curl -s -D - -o /dev/null -H "Origin: https://evil.example.com" -H "Authorization: Api-Key <key>" https://backend.kipps.ai/tenant/user-profile/
```
Response headers include:
```
access-control-allow-origin: https://evil.example.com
access-control-allow-credentials: true
```

Impact: reflecting any origin together with `Access-Control-Allow-Credentials: true` is a misconfiguration. If any authenticated flow uses cookies, a malicious website a logged-in user visits could read API responses.

Caveat: the dashboard authenticates with a Bearer token from localStorage, not cookies, which lowers the practical risk. It is still a misconfiguration and should be fixed to an allowlist of known origins.

Expected: echo only trusted origins, or do not set `Access-Control-Allow-Credentials: true` with a reflected origin.

---

## Business logic and pricing in the docs

Comparison of the published docs against our own account's plan values (read from `GET /tenant/user-profile/`) on 16 Dec 2026.

### Confirmed (reproducible)

| # | Docs / site say | Reality | Problem |
|---|---|---|---|
| B1 | Pricing page lists plans | `https://www.kipps.ai/pricing` shows "Loading your pricing plans..." and the Chat and WhatsApp pricing tables are empty | Visitors cannot see prices |
| B2 | "$0.01 per credit" | Same calculator shows "1,000 credits = $11.11" (about $0.0111/credit) | The pricing calculator contradicts itself |
| B3 | "Only one Developer API Key can be active per account" | Same page: "Multiple keys can be active simultaneously" | Two opposite rules on one page (same as #5) |
| B4 | The key "grants full API access, including managing agents" | Agent, template and Knowledge Base endpoints return 401 with a valid key | The documented capability is false (same as #12) |

### To clarify (our account differs; may be plan-specific)

| # | Docs say | Our plan (API) | Note |
|---|---|---|---|
| B5 | Concurrent calls default is 4 | `concurrent_calls_allowed = 3` | Confirm whether 4 is the real default |
| B6 | Extra WhatsApp number costs 999 credits/month | `per_number_cost_per_month_in_inr = 500`; 999 is the WhatsApp integration price | Docs appear to conflate two charges and mix credits with INR |
| B7 | Voice priced per minute (3 credits/min engine + 1/min telephony) | `credit_billing_unit = "second"`, `platform_fees_per_minute = 1.5` | Per-minute vs per-second, and the figures do not reconcile; show the full breakdown |
| B8 | Plan object text: "100 credits to get you started" | `credits_remaining = 0` | No credit amount in the docs, and the stated 100 does not match the account |

---

## Email template for reporting

```
Subject: Bug report – <short title> (Hackathon S2, Repairo)

Hi Kipps team,

Component: <node / docs page / API>
Severity: <High / Medium / Low>

What happens:
<1–2 lines>

Steps to reproduce:
1.
2.
3.

Expected:
Actual:

Evidence: <file + line / screenshot / request body>
Suggested fix: <optional>

Thanks,
Fleming John
```
