# Meta Lead Ads: React Native (Live Leads PoC)

A proof of concept where a lead submitted through a **Meta Lead Ad form** shows up **live** in an already-open **React Native** screen, with no action on the device.

Built with Meta's **Lead Testing Tool** (no real ads), a small **Node.js + Express + TypeScript** backend, and an **Expo React Native** app that polls the backend every 3 seconds.

---

## Architecture

![Architecture diagram](docs/architecture.png)

### Flow

1. **Meta Lead Testing Tool** creates a test lead. Meta sends a `POST /webhook` event (carrying the `leadgen_id` and an `X-Hub-Signature-256` header) to the backend through an **ngrok** HTTPS.
2. **Signature check:** `verifySign.ts` computes an HMAC-SHA256 of the **raw request body** with the App Secret and compares it to the header in constant time. Invalid requests are rejected.
3. **Respond fast:** `webhookController.ts` returns `200` immediately so Meta doesn't retry, then processes the event asynchronously.
4. **Hydrate:** the backend calls the Graph API (`GET /{leadgen_id}?fields=created_time,ad_id,form_id,field_data`) to fetch the full lead and normalises name, email and phone.
5. **Store:** `addLead()` saves it in `leadStore.ts` (an array plus a `Set` of IDs) and ignores duplicates.
6. **Poll:** the app calls `GET /leads?since=<latest leadgen_id>` every 3 seconds and prepends any new leads to its `FlatList`.
7. **Webhook setup:** Meta also calls `GET /webhook` once to verify the callback URL (`hub.mode`, `hub.verify_token`, `hub.challenge`).

---

## Project structure

```
meta-leads-poc/
├── src/                        # Backend (Express + TypeScript)
│   ├── index.ts                # Entry point, captures raw body, mounts routes
│   ├── routes/
│   │   ├── webhookRoutes.ts    # GET (verify) and POST (events) /webhook
│   │   └── leadRoutes.ts       # GET /leads
│   ├── controllers/
│   │   ├── webhookController.ts  # Verification, event handling, Graph API hydration
│   │   └── leadController.ts     # Returns leads (supports ?since=)
│   ├── middleware/
│   │   └── verifySign.ts       # X-Hub-Signature-256 HMAC check
│   ├── store/
│   │   └── leadStore.ts        # In-memory leads + dedupe Set
│   └── types/
├── mobile-app/                 # Expo React Native app
│   └── App.tsx                 # Leads list, 3s polling, AppState handling
└── docs/architecture.png
```

## API

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/webhook` | Meta's callback verification handshake |
| `POST` | `/webhook` | Receives `leadgen` events (signature verified) |
| `GET` | `/leads` | Returns stored leads, newest first |
| `GET` | `/leads?since=<leadgen_id>` | Returns only leads newer than that ID |

---

## Setup

### Prerequisites
- Node.js 18+
- A Meta Developer App (Business type) with the **Webhooks** product, plus a Facebook Page with a published Instant Lead Form
- [ngrok](https://ngrok.com/) (or any HTTPS tunnel)
- Expo Go on a phone, or an emulator

### 1. Backend

```bash
npm install
```

Create a `.env` in the project root (it is gitignored):

```env
ACCESS_TOKEN=<long-lived Page access token>
PAGE_ID=<facebook page id>
APP_SECRET=<meta app secret>
VERIFY_TOKEN=<any string, must match the one set in the Meta dashboard>
PORT=3000
```

Start the server and expose it:

```bash
npm run dev
ngrok http 3000
```

### 2. Meta configuration
1. In the App Dashboard -> Webhooks -> **Page**, set the callback URL to `https://<your-ngrok-domain>/webhook` with your `VERIFY_TOKEN`, and subscribe to **`leadgen`**.
2. Subscribe the app to the Page:
   `POST /{page-id}/subscribed_apps?subscribed_fields=leadgen`
3. Required permissions on the token: `leads_retrieval`, `pages_manage_metadata`, `pages_show_list`, `pages_read_engagement`.

### 3. Mobile app

```bash
cd mobile-app
npm install
```

Set `API_BASE_URL` at the top of `App.tsx` to your public ngrok URL, then:

```bash
npx expo start
```

Open it in Expo Go and leave the **Recent Leads** screen open.

### 4. Try it
Open Meta's **Lead Ads Testing Tool**, pick the Page and form, and click **Create lead**. The lead appears in the app within about 3 seconds, without touching the phone.
Only one test lead can exist per form, so click **Delete lead** before creating the next one.

---

## Assumptions

**1. In-memory storage is sufficient.**
Leads live in a JS array and a `Set`. This is a PoC, so losing data on a server restart is acceptable. A database (e.g. PostgreSQL) would be used in production.

**2. Standard form fields.**
The form uses standard fields (name, email, phone). The parser matches field names loosely (`full_name`/`name`, `email`, `phone`) and falls back to "Unknown" or "not provided". Custom questions are not displayed.

**3. Single tenant / single Page.**
One Page, one form and one access token set via `.env`. Multi-page or multi-account support is out of scope.

**4. Open access to the `/leads` endpoint.**
`GET /leads` has no authentication, since this is a demo and the app has no login. A real deployment would add auth (e.g. a token) and rate limiting. The webhook endpoint itself is protected by signature verification.

**5. A 3-second delay is acceptable.**
"Live" means a new lead appears within one polling interval (up to about 3 seconds), not instantly.

**6. Reliable network and a stable ngrok URL.**
The app has a fixed `API_BASE_URL` and assumes the tunnel stays up. A free ngrok URL that changes on restart requires updating both the Meta callback and the app.

**7. Meta's webhook retries are handled via deduplication.**
Meta may deliver the same event more than once. Leads are keyed by `leadgen_id` and repeats are ignored.

**8. Timezones.**
Timestamps are stored as ISO strings (UTC) and shown in the **device's local time** via `toLocaleTimeString()`.

## Tech stack

Node.js · Express 5 · TypeScript · Expo / React Native · Meta Webhooks + Graph API · ngrok