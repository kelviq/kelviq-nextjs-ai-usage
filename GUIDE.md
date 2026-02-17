# Building Usage-Based AI Billing with Kelviq and Next.js

A step-by-step tutorial for integrating Kelviq's usage-based billing, entitlement management, and checkout into a Next.js application. By the end, you'll have a working app that meters AI token usage in real-time, enforces plan limits, gates features by subscription tier, and handles plan upgrades through Kelviq checkout.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Project Setup](#2-project-setup)
3. [Kelviq Dashboard Configuration](#3-kelviq-dashboard-configuration)
4. [Install Kelviq SDKs](#4-install-kelviq-sdks)
5. [Environment Variables](#5-environment-variables)
6. [Server-Side SDK Setup (Node)](#6-server-side-sdk-setup-node)
7. [Client-Side SDK Setup (React)](#7-client-side-sdk-setup-react)
8. [Reading Entitlements on the Client](#8-reading-entitlements-on-the-client)
9. [Reporting Usage to Kelviq](#9-reporting-usage-to-kelviq)
10. [Optimistic UI Updates with Server Confirmation](#10-optimistic-ui-updates-with-server-confirmation)
11. [Enforcing Usage Limits](#11-enforcing-usage-limits)
12. [Gating Features by Plan](#12-gating-features-by-plan)
13. [Fetching Subscriptions (Current Plan Detection)](#13-fetching-subscriptions-current-plan-detection)
14. [Kelviq Checkout Integration](#14-kelviq-checkout-integration)
15. [Putting It All Together](#15-putting-it-all-together)
16. [Architecture Overview](#16-architecture-overview)

---

## 1. Prerequisites

- **Node.js 18+** installed
- A **Kelviq account** with access to the dashboard ([app.kelviq.com](https://app.kelviq.com))
- Basic familiarity with Next.js (App Router) and TypeScript

---

## 2. Project Setup

Create a new Next.js project with TypeScript and Tailwind CSS:

```bash
npx create-next-app@latest my-app --typescript --tailwind --app --src-dir
cd my-app
```

This gives you a Next.js App Router project with TypeScript and Tailwind CSS preconfigured.

---

## 3. Kelviq Dashboard Configuration

Before writing any code, set up your product catalog in the Kelviq dashboard.

### 3.1 Create Features

Features define what capabilities your product offers. There are two types:

- **Meter** features — track numeric usage (e.g., API calls, tokens, storage)
- **Switch** features — boolean on/off access (e.g., premium model access)

Create these features in your Kelviq dashboard:

| Feature ID | Type | Description |
|---|---|---|
| `ai-tokens-month` | Meter | Monthly AI token allowance |
| `gpt-4-model-access` | Switch | Access to GPT-4 model |
| `gpt-3-5-model-access` | Switch | Access to GPT-3.5 model |
| `priority-response-speed` | Switch | Priority processing |
| `chat-history-export` | Switch | Ability to export chat history |

> **Important:** The feature IDs you create in the dashboard must exactly match the IDs you use in your code. These are case-sensitive strings.

### 3.2 Create Plans

Create plans that bundle features with specific limits:

| Plan | Price | ai-tokens-month | gpt-4-model-access | priority-response-speed | chat-history-export |
|---|---|---|---|---|---|
| Free | $0/mo | 500 tokens | No | No | No |
| Pro | $29/mo | 10,000 tokens | Yes | Yes | Yes |
| Enterprise | $99/mo | 500,000 tokens | Yes | Yes | Yes |

### 3.3 Get Your API Keys

From the Kelviq dashboard, copy:

- **Server API key** — starts with `server-...` (used in your backend, never exposed to the browser)
- **Client API key** — starts with `client-...` (safe for browser use, read-only entitlement access)
- **API base URL** — the base URL for your Kelviq environment
- **Edge API URL** — the edge endpoint for client-side SDK calls

### 3.4 Create a Test Customer

Create a customer in the dashboard and subscribe them to one of your plans. Note the customer ID — you'll use it throughout the integration.

---

## 4. Install Kelviq SDKs

Kelviq provides two SDKs:

- **`@kelviq/node-sdk`** — Server-side SDK for usage reporting, entitlement fetching, checkout, and subscriptions
- **`@kelviq/react-sdk`** — Client-side SDK with React hooks for reading entitlements

```bash
npm install @kelviq/node-sdk @kelviq/react-sdk
```

**Why two SDKs?**

| SDK | Runs on | Purpose |
|---|---|---|
| `@kelviq/node-sdk` | Server (API routes) | Report usage, create checkout sessions, fetch subscriptions |
| `@kelviq/react-sdk` | Browser (React components) | Read entitlements with hooks, get real-time feature access |

The server SDK uses your secret server key and should never be imported in client components. The React SDK uses a read-only client key that's safe for the browser.

---

## 5. Environment Variables

Create a `.env.local` file in your project root:

```env
# Kelviq API Keys
KELVIQ_API_KEY=server-your-server-key-here
KELVIQ_API_BASE_URL=https://api.kelviq.com
NEXT_PUBLIC_KELVIQ_CLIENT_KEY=client-your-client-key-here
NEXT_PUBLIC_KELVIQ_EDGE_URL=https://edge.api.kelviq.com/api/v1/

# Your test customer ID
NEXT_PUBLIC_DEMO_CUSTOMER_ID=your-customer-id

# App URL (for checkout redirect)
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser. The `KELVIQ_API_KEY` (server key) is **not** prefixed, so it stays server-side only.

---

## 6. Server-Side SDK Setup (Node)

Create a shared Kelviq client instance for use in all your API routes.

**`src/lib/kelviq.ts`**

```typescript
import { Kelviq } from "@kelviq/node-sdk";

export const kelviq = new Kelviq({
  accessToken: process.env.KELVIQ_API_KEY!,
  baseUrl: process.env.KELVIQ_API_BASE_URL || "https://api.kelviq.com",
});
```

This file is only imported in server-side code (API routes). It uses the secret server key to authenticate.

### Key methods available

| Method | Purpose |
|---|---|
| `kelviq.reporting.reportUsage(...)` | Report metered usage (tokens, API calls, etc.) |
| `kelviq.entitlements.getEntitlement(...)` | Fetch a single entitlement for a customer |
| `kelviq.entitlements.getAllEntitlements(...)` | Fetch all entitlements for a customer |
| `kelviq.checkout.createSession(...)` | Create a hosted checkout session |

---

## 7. Client-Side SDK Setup (React)

The React SDK provides a context provider and hooks. Wrap your app in `KelviqProvider` so that all components can access entitlement data.

**`src/components/providers.tsx`**

```typescript
"use client";

import { KelviqProvider } from "@kelviq/react-sdk";

const CUSTOMER_ID = process.env.NEXT_PUBLIC_DEMO_CUSTOMER_ID || "demo";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <KelviqProvider
      customerId={CUSTOMER_ID}
      accessToken={process.env.NEXT_PUBLIC_KELVIQ_CLIENT_KEY!}
      apiUrl={process.env.NEXT_PUBLIC_KELVIQ_EDGE_URL!}
    >
      {children}
    </KelviqProvider>
  );
}
```

Then wrap your root layout:

**`src/app/layout.tsx`**

```typescript
import { Providers } from "@/components/providers";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  );
}
```

The `KelviqProvider` takes three required props:

| Prop | Description |
|---|---|
| `customerId` | The Kelviq customer ID to fetch entitlements for |
| `accessToken` | Your client-side API key (`client-...`) |
| `apiUrl` | The Kelviq edge API URL |

On mount, the provider fetches all entitlements for the customer. Child components can then access this data via hooks.

---

## 8. Reading Entitlements on the Client

The React SDK provides two hooks for reading entitlements:

### `useMeteredEntitlement(featureId)` — For usage-tracked features

Returns current usage, limit, and loading state for a metered feature.

```typescript
import { useMeteredEntitlement } from "@kelviq/react-sdk";

function UsageMeter() {
  const tokenEntitlement = useMeteredEntitlement("ai-tokens-month");

  if (tokenEntitlement.isLoading) return <p>Loading...</p>;

  const used = tokenEntitlement.data?.used ?? 0;
  const limit = tokenEntitlement.data?.limit ?? 0;
  const remaining = Math.max(0, limit - used);

  return (
    <div>
      <p>{used} / {limit} tokens used</p>
      <p>{remaining} remaining</p>
    </div>
  );
}
```

**What `useMeteredEntitlement` returns:**

```typescript
{
  data: {
    used: number;    // Current usage count
    limit: number;   // Maximum allowed usage
  } | null;
  isLoading: boolean;
}
```

### `useBooleanEntitlement(featureId)` — For on/off features

Returns whether the customer has access to a feature.

```typescript
import { useBooleanEntitlement } from "@kelviq/react-sdk";

function ModelSelector() {
  const gpt4Access = useBooleanEntitlement("gpt-4-model-access");

  const hasGpt4 = gpt4Access.data?.hasAccess ?? false;

  return (
    <select>
      <option value="gpt-3.5-turbo">GPT-3.5</option>
      <option value="gpt-4" disabled={!hasGpt4}>
        GPT-4 {!hasGpt4 && "(Pro)"}
      </option>
    </select>
  );
}
```

**What `useBooleanEntitlement` returns:**

```typescript
{
  data: {
    hasAccess: boolean;  // Whether the customer has this feature
  } | null;
  isLoading: boolean;
}
```

> **Important:** These hooks fetch entitlement data once when the component mounts (via the provider). They reflect the state at page load. To get updated values after reporting usage, you need the server confirmation pattern described in [Step 10](#10-optimistic-ui-updates-with-server-confirmation).

---

## 9. Reporting Usage to Kelviq

When a user performs a billable action (e.g., sends an AI message), report the usage to Kelviq from your backend.

### 9.1 Create the Usage API Route

**`src/app/api/usage/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { kelviq } from "@/lib/kelviq";

export async function POST(request: NextRequest) {
  const { customerId, featureId, value, behaviour } = await request.json();

  try {
    // 1. Report usage to Kelviq
    await kelviq.reporting.reportUsage({
      customerId,
      featureId,
      value,
      behaviour: behaviour || "DELTA",
    });

    // 2. Fetch the updated entitlement to get confirmed usage
    const entitlement = await kelviq.entitlements.getEntitlement({
      customerId,
      featureId,
    });

    return NextResponse.json(entitlement);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to report usage", details: String(error) },
      { status: 500 }
    );
  }
}
```

### 9.2 Understanding `reportUsage` Parameters

| Parameter | Description |
|---|---|
| `customerId` | The Kelviq customer ID |
| `featureId` | The meter feature ID (e.g., `"ai-tokens-month"`) |
| `value` | The amount to report (e.g., `150` tokens) |
| `behaviour` | `"DELTA"` to increment, or `"SET"` to replace the current value |

**`DELTA` vs `SET`:**
- Use `"DELTA"` when reporting incremental usage (e.g., "this request used 150 tokens")
- Use `"SET"` when reporting absolute values (e.g., "total storage is now 2.5 GB")

### 9.3 Why Report + Fetch in One Route?

We combine `reportUsage` and `getEntitlement` in a single API route so that the client gets confirmed usage values back in one round trip. This avoids the need for a separate call to refresh entitlements after reporting.

### 9.4 Call from the Client

```typescript
async function reportUsage(tokens: number) {
  const res = await fetch("/api/usage", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerId: "your-customer-id",
      featureId: "ai-tokens-month",
      value: tokens,
      behaviour: "DELTA",
    }),
  });
  const data = await res.json();
  // data.entitlements[0] contains { currentUsage, usageLimit, ... }
}
```

---

## 10. Optimistic UI Updates with Server Confirmation

There's a UX challenge: `reportUsage` takes a network round trip, but you want the meter to update instantly when the user sends a message. The solution is **optimistic updates** — update the UI immediately, then reconcile with server-confirmed values.

### The Pattern

```typescript
"use client";

import { useState } from "react";
import { useMeteredEntitlement } from "@kelviq/react-sdk";

function ChatWithUsage() {
  // Server-confirmed values (set after reportUsage returns)
  const [serverUsage, setServerUsage] = useState<number | null>(null);
  const [serverLimit, setServerLimit] = useState<number | null>(null);

  // Optimistic offset (incremented instantly, reset on server confirm)
  const [localTokenOffset, setLocalTokenOffset] = useState(0);

  // React SDK initial load
  const tokenEntitlement = useMeteredEntitlement("ai-tokens-month");

  // Prefer server-confirmed values, fall back to SDK initial load
  const baseUsage = serverUsage ?? (tokenEntitlement.data?.used ?? 0);
  const tokenUsage = baseUsage + localTokenOffset;
  const tokenLimit = serverLimit ?? (tokenEntitlement.data?.limit ?? 1000);

  async function reportUsage(tokens: number) {
    try {
      const res = await fetch("/api/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: "your-customer-id",
          featureId: "ai-tokens-month",
          value: tokens,
          behaviour: "DELTA",
        }),
      });
      const data = await res.json();

      // Server confirmed — update with real values, reset offset
      const ent = data.entitlements?.[0];
      if (ent) {
        setServerUsage(ent.currentUsage ?? 0);
        setServerLimit(ent.usageLimit ?? tokenLimit);
        setLocalTokenOffset(0); // Reset optimistic offset
      }
    } catch {
      // Report failed — optimistic offset stays until next success
    }
  }

  async function handleSendMessage() {
    // ... send message to your AI endpoint ...
    const tokensUsed = 150; // from your AI response

    // 1. Update meter instantly (optimistic)
    setLocalTokenOffset((prev) => prev + tokensUsed);

    // 2. Report to Kelviq in background (server confirmation)
    reportUsage(tokensUsed);
  }

  return (
    <div>
      <p>Usage: {tokenUsage} / {tokenLimit}</p>
      {/* ... rest of your UI ... */}
    </div>
  );
}
```

### How It Works

1. **Initial load** — `useMeteredEntitlement` fetches usage from Kelviq via the React SDK
2. **User sends a message** — `localTokenOffset` increments instantly (UI updates immediately)
3. **Background report** — `/api/usage` reports to Kelviq and fetches confirmed values
4. **Server confirms** — `serverUsage` is set with real values, `localTokenOffset` resets to 0
5. **Net effect** — The meter jumps instantly, then reconciles to the exact server value

This gives you responsive UI without waiting for network round trips.

---

## 11. Enforcing Usage Limits

Once you have usage and limit values, enforce them in your UI:

```typescript
const atLimit = tokenLimit > 0 && tokenUsage >= tokenLimit;

return (
  <div>
    {atLimit && (
      <div className="bg-red-50 text-red-700 p-4 rounded">
        You have reached your token limit.{" "}
        <a href="/pricing" className="font-semibold underline">
          Upgrade your plan
        </a>{" "}
        to continue.
      </div>
    )}

    <input
      placeholder={atLimit ? "Token limit reached" : "Type a message..."}
      disabled={atLimit}
    />

    <button disabled={atLimit}>Send</button>
  </div>
);
```

The limit is enforced both client-side (for UX) and server-side (Kelviq rejects `reportUsage` calls that would exceed the limit). This means even if someone bypasses the UI, Kelviq still enforces the limit on the backend.

---

## 12. Gating Features by Plan

Use `useBooleanEntitlement` to show/hide or enable/disable features based on the customer's plan:

```typescript
import { useBooleanEntitlement } from "@kelviq/react-sdk";

function FeatureGating() {
  const gpt4Access = useBooleanEntitlement("gpt-4-model-access");
  const prioritySpeed = useBooleanEntitlement("priority-response-speed");
  const chatExport = useBooleanEntitlement("chat-history-export");

  const hasGpt4 = gpt4Access.data?.hasAccess ?? false;
  const hasPriority = prioritySpeed.data?.hasAccess ?? false;
  const hasExport = chatExport.data?.hasAccess ?? false;

  return (
    <div>
      {/* Gate model selection */}
      <select>
        <option value="gpt-3.5-turbo">GPT-3.5</option>
        <option value="gpt-4" disabled={!hasGpt4}>
          GPT-4 {!hasGpt4 && "(Pro plan required)"}
        </option>
      </select>

      {/* Show entitlement badges */}
      <div>
        <span>Priority speed: {hasPriority ? "Active" : "Locked"}</span>
        <span>Chat export: {hasExport ? "Active" : "Locked"}</span>
      </div>

      {/* Conditionally render features */}
      {hasExport && (
        <button onClick={exportChat}>Export Chat History</button>
      )}
    </div>
  );
}
```

**Patterns for feature gating:**

| Pattern | Use when |
|---|---|
| `disabled={!hasFeature}` | The UI element should be visible but non-interactive |
| `{hasFeature && <Component />}` | The feature should be completely hidden |
| Show with "(Pro)" label | You want to upsell the feature |

---

## 13. Fetching Subscriptions (Current Plan Detection)

To show which plan a customer is currently on (e.g., on a pricing page), fetch their subscriptions.

**`src/app/api/subscriptions/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { kelviq } from "@/lib/kelviq";

export async function GET(request: NextRequest) {
  const customerId = request.nextUrl.searchParams.get("customerId");

  if (!customerId) {
    return NextResponse.json(
      { error: "customerId is required" },
      { status: 400 }
    );
  }

  try {
    const data = await kelviq._request(
      "GET",
      "/subscriptions/",
      undefined,
      { customer_id: customerId }
    );
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch subscriptions", details: String(error) },
      { status: 500 }
    );
  }
}
```

> **Note:** We use `kelviq._request()` here to make a direct HTTP call through the SDK's authenticated client. This ensures the correct base URL and auth headers are used.

### Use on a Pricing Page

```typescript
"use client";

import { useState, useEffect } from "react";

function PricingPage() {
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);

  useEffect(() => {
    async function fetchSubscription() {
      try {
        const res = await fetch(
          `/api/subscriptions?customerId=your-customer-id`
        );
        const data = await res.json();

        // Find the active subscription
        const activeSub = data.results?.find(
          (sub: { status: string }) => sub.status === "active"
        );

        if (activeSub?.plan?.identifier) {
          setCurrentPlan(activeSub.plan.identifier);
        }
      } catch {
        // No subscription found
      }
    }
    fetchSubscription();
  }, []);

  const plans = [
    { identifier: "free", name: "Free", price: "$0" },
    { identifier: "pro", name: "Pro", price: "$29/mo" },
    { identifier: "enterprise", name: "Enterprise", price: "$99/mo" },
  ];

  return (
    <div>
      {plans.map((plan) => {
        const isCurrent = currentPlan === plan.identifier;

        return (
          <div key={plan.identifier}>
            {isCurrent && <span>Current Plan</span>}
            <h2>{plan.name}</h2>
            <p>{plan.price}</p>
            <button disabled={isCurrent}>
              {isCurrent ? "Current Plan" : `Get ${plan.name}`}
            </button>
          </div>
        );
      })}
    </div>
  );
}
```

### Subscription Response Structure

The `/subscriptions/` endpoint returns:

```json
{
  "results": [
    {
      "status": "active",
      "plan": {
        "identifier": "pro",
        "name": "Pro"
      }
    }
  ]
}
```

Filter for `status === "active"` to find the customer's current plan.

---

## 14. Kelviq Checkout Integration

To let customers upgrade or change plans, create a Kelviq checkout session and redirect them.

**`src/app/api/checkout/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { kelviq } from "@/lib/kelviq";

export async function POST(request: NextRequest) {
  const { planIdentifier, customerId, chargePeriod } = await request.json();

  try {
    const data = await kelviq.checkout.createSession({
      planIdentifier,
      chargePeriod: chargePeriod || "MONTHLY",
      customerId,
      successUrl: `${process.env.NEXT_PUBLIC_APP_URL}/chat`,
    });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create checkout session", details: String(error) },
      { status: 500 }
    );
  }
}
```

### Call from the Client

```typescript
async function handleCheckout(planIdentifier: string) {
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      planIdentifier,
      customerId: "your-customer-id",
      chargePeriod: "MONTHLY",
    }),
  });

  const data = await res.json();

  if (data.checkoutUrl) {
    // Redirect to Kelviq-hosted checkout page
    window.location.href = data.checkoutUrl;
  }
}
```

### `createSession` Parameters

| Parameter | Description |
|---|---|
| `planIdentifier` | The plan ID from your Kelviq dashboard (e.g., `"pro"`) |
| `chargePeriod` | `"MONTHLY"` or `"YEARLY"` |
| `customerId` | The Kelviq customer ID |
| `successUrl` | Where to redirect after successful checkout |

After checkout, Kelviq automatically updates the customer's subscription and entitlements. The next time your app loads, the React SDK will reflect the new plan.

---

## 15. Putting It All Together

Here's the complete flow of a user chatting, hitting their limit, and upgrading:

### Flow 1: Sending a Message

```
User types message
       ↓
Client sends to /api/chat → AI processes and returns response + token count
       ↓
Client updates localTokenOffset (instant meter update)
       ↓
Client calls /api/usage in background
       ↓
Server: kelviq.reporting.reportUsage() → reports token delta
Server: kelviq.entitlements.getEntitlement() → fetches confirmed usage
       ↓
Client receives confirmed { currentUsage, usageLimit }
       ↓
Client sets serverUsage, resets localTokenOffset
       ↓
Meter shows accurate server-confirmed value
```

### Flow 2: Hitting the Limit

```
tokenUsage >= tokenLimit
       ↓
UI shows "Token limit reached" warning
Input and Send button become disabled
"Upgrade your plan" link appears
       ↓
User clicks → navigates to /pricing
```

### Flow 3: Upgrading

```
User on /pricing page
       ↓
Fetch /api/subscriptions → show "Current Plan" badge
       ↓
User clicks "Get Pro" button
       ↓
Client calls /api/checkout → kelviq.checkout.createSession()
       ↓
Redirect to Kelviq checkout page
       ↓
User completes payment
       ↓
Redirect back to /chat (successUrl)
       ↓
KelviqProvider reloads entitlements → new limits active
```

---

## 16. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│  Browser (React)                                            │
│                                                             │
│  KelviqProvider (React SDK)                                 │
│    ├── useMeteredEntitlement("ai-tokens-month")             │
│    ├── useBooleanEntitlement("gpt-4-model-access")          │
│    └── useBooleanEntitlement("priority-response-speed")     │
│                                                             │
│  Chat Page                                                  │
│    ├── Reads entitlements from hooks (initial load)         │
│    ├── Optimistic local offset (instant UI update)          │
│    └── Calls /api/usage, /api/chat                          │
│                                                             │
│  Pricing Page                                               │
│    ├── Calls /api/subscriptions (current plan)              │
│    └── Calls /api/checkout (plan upgrade)                   │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTP (fetch)
┌──────────────────────────▼──────────────────────────────────┐
│  Next.js API Routes (Server)                                │
│                                                             │
│  Kelviq Node SDK (server key)                               │
│    ├── /api/usage     → reportUsage + getEntitlement        │
│    ├── /api/checkout  → checkout.createSession              │
│    └── /api/subscriptions → _request("/subscriptions/")     │
└──────────────────────────┬──────────────────────────────────┘
                           │ HTTPS
┌──────────────────────────▼──────────────────────────────────┐
│  Kelviq Platform                                            │
│    ├── Usage metering and storage                           │
│    ├── Entitlement evaluation                               │
│    ├── Subscription management                              │
│    └── Hosted checkout                                      │
└─────────────────────────────────────────────────────────────┘
```

### Key Design Decisions

| Decision | Why |
|---|---|
| **React SDK for initial entitlement load** | Fetches all entitlements on page load without custom API routes |
| **Node SDK for usage reporting** | Server key is required; never expose it to the browser |
| **Optimistic UI + server confirmation** | Instant meter updates without waiting for network round trips |
| **Combined report + fetch in `/api/usage`** | One round trip gives you both: usage reported and confirmed values returned |
| **`_request()` for subscriptions** | Uses the SDK's built-in auth and base URL handling |

### Security

- **Server key** (`KELVIQ_API_KEY`) is only used in API routes — never in client components
- **Client key** (`NEXT_PUBLIC_KELVIQ_CLIENT_KEY`) is read-only — it can fetch entitlements but cannot report usage or modify data
- **Usage reporting** goes through your API routes, where you can add your own auth and validation before forwarding to Kelviq
