# AI Chat Playground — Kelviq Demo

A Next.js demo app showcasing **usage-based billing** and **entitlement management** powered by [Kelviq](https://kelviq.com).

Users chat with an AI assistant, and every message consumes tokens that are metered, tracked, and enforced in real-time through Kelviq's APIs.

## What it demonstrates

- **Real-time usage metering** — Token consumption reported to Kelviq after each message, with live sidebar updates
- **Entitlement enforcement** — Features like GPT-4 access, priority speed, and chat export are gated by plan
- **Usage limits** — Users are blocked when they hit their token limit, with an upgrade prompt
- **Plan-aware pricing page** — Shows the customer's current plan and allows checkout for upgrades
- **Kelviq checkout integration** — Redirects to Kelviq-hosted checkout for plan changes

## Tech stack

- **Next.js 16** (App Router, TypeScript, React 19)
- **Tailwind CSS v4**
- **@kelviq/react-sdk** — Client-side entitlement hooks
- **@kelviq/node-sdk** — Server-side usage reporting and entitlement fetching

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example env file and fill in your Kelviq API keys:

```bash
cp .env.example .env.local
```

Get your keys from the [Kelviq dashboard](https://app.kelviq.com):
- **Server key** (`KELVIQ_API_KEY`) — for server-side SDK calls
- **Client key** (`NEXT_PUBLIC_KELVIQ_CLIENT_KEY`) — for React SDK hooks
- **Customer ID** (`NEXT_PUBLIC_DEMO_CUSTOMER_ID`) — the customer to demo with

### 3. Configure features in Kelviq

Create these features in your Kelviq dashboard:

| Feature ID | Type | Description |
|---|---|---|
| `ai-tokens-month` | Meter | Monthly AI token allowance |
| `gpt-4-model-access` | Switch | GPT-4 model access |
| `gpt-3-5-model-access` | Switch | GPT-3.5 model access |
| `basic-chat-interface` | Switch | Basic chat interface |
| `priority-response-speed` | Switch | Priority response speed |
| `chat-history-export` | Switch | Chat history export |

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Project structure

```
src/
├── app/
│   ├── chat/page.tsx          # Chat interface with real-time usage tracking
│   ├── pricing/page.tsx       # Pricing page with current plan detection
│   ├── api/
│   │   ├── chat/route.ts      # Mock AI responses (no OpenAI key needed)
│   │   ├── usage/route.ts     # Report usage + fetch updated entitlement
│   │   ├── checkout/route.ts  # Create Kelviq checkout session
│   │   └── subscriptions/     # Fetch customer subscriptions
│   └── layout.tsx             # Root layout with Kelviq provider
├── components/
│   ├── providers.tsx          # KelviqProvider wrapper
│   ├── nav.tsx                # Navigation bar
│   └── usage-sidebar.tsx      # Live usage meter sidebar
└── lib/
    ├── kelviq.ts              # Node SDK client instance
    └── constants.ts           # Feature IDs and plan definitions
```

## How usage tracking works

1. User sends a chat message
2. The mock AI responds with simulated token counts
3. The UI updates optimistically (instant meter update)
4. `/api/usage` reports the token delta to Kelviq and fetches the confirmed entitlement
5. Server-confirmed usage replaces the optimistic value

## License

MIT
