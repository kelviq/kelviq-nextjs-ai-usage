"use client";

import { useState, useEffect } from "react";
import { PLANS, DEMO_CUSTOMER_ID } from "@/lib/constants";

export default function PricingPage() {
  const [loading, setLoading] = useState<string | null>(null);
  const [currentPlan, setCurrentPlan] = useState<string | null>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);

  useEffect(() => {
    async function fetchSubscription() {
      try {
        const res = await fetch(
          `/api/subscriptions?customerId=${DEMO_CUSTOMER_ID}`
        );
        const data = await res.json();
        const activeSub = data.results?.find(
          (sub: { status: string }) => sub.status === "active"
        );
        if (activeSub?.plan?.identifier) {
          setCurrentPlan(activeSub.plan.identifier);
        }
      } catch {
        // No subscription found
      } finally {
        setSubscriptionLoading(false);
      }
    }
    fetchSubscription();
  }, []);

  async function handleCheckout(planIdentifier: string) {
    setLoading(planIdentifier);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planIdentifier,
          customerId: DEMO_CUSTOMER_ID,
          chargePeriod: "MONTHLY",
        }),
      });

      const data = await res.json();

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      }
    } catch {
      // Checkout not configured yet
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight">
          Simple, usage-based pricing
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Pay for what you use. Every AI token is tracked and billed
          automatically.
        </p>
      </div>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.identifier;

          return (
          <div
            key={plan.identifier}
            className={`flex flex-col rounded-2xl border p-8 ${
              isCurrent
                ? "border-primary ring-2 ring-primary/20"
                : plan.highlighted
                  ? "border-primary bg-primary/[0.02] shadow-lg shadow-primary/10"
                  : "border-border"
            }`}
          >
            {isCurrent ? (
              <span className="mb-4 w-fit rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                Current Plan
              </span>
            ) : plan.highlighted ? (
              <span className="mb-4 w-fit rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                Most Popular
              </span>
            ) : null}

            <h2 className="text-2xl font-bold">{plan.name}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {plan.description}
            </p>

            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-bold">{plan.price}</span>
              <span className="text-sm text-muted-foreground">
                {plan.period}
              </span>
            </div>

            <button
              onClick={() => handleCheckout(plan.identifier)}
              disabled={isCurrent || loading === plan.identifier || subscriptionLoading}
              className={`mt-8 rounded-lg px-5 py-3 text-sm font-medium transition-colors ${
                isCurrent
                  ? "border border-green-200 bg-green-50 text-green-700 cursor-not-allowed"
                  : plan.highlighted
                    ? "bg-primary text-primary-foreground hover:bg-accent"
                    : "border border-border bg-background hover:bg-muted"
              } disabled:opacity-50`}
            >
              {isCurrent
                ? "Current Plan"
                : loading === plan.identifier
                  ? "Loading..."
                  : `Get ${plan.name}`}
            </button>

            <ul className="mt-8 flex flex-col gap-3">
              {plan.features.map((feature) => (
                <li
                  key={feature.featureId + feature.label}
                  className="flex items-start gap-2 text-sm text-muted-foreground"
                >
                  <svg
                    className="mt-0.5 h-4 w-4 shrink-0 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="m4.5 12.75 6 6 9-13.5"
                    />
                  </svg>
                  {feature.label}
                </li>
              ))}
            </ul>
          </div>
          );
        })}
      </div>

      {/* How it works */}
      <div className="mt-20 rounded-2xl border border-border bg-muted/30 p-10">
        <h2 className="text-center text-2xl font-bold">How billing works</h2>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z"
                />
              </svg>
            </div>
            <h3 className="mt-4 font-semibold">1. Use AI</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Send messages in the chat. Each request consumes tokens based on
              input and output length.
            </p>
          </div>
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"
                />
              </svg>
            </div>
            <h3 className="mt-4 font-semibold">2. Track in real-time</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Kelviq meters every token in real-time. View your usage live in
              the sidebar.
            </p>
          </div>
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"
                />
              </svg>
            </div>
            <h3 className="mt-4 font-semibold">3. Automatic billing</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Hit your limit? Upgrade seamlessly. Kelviq handles entitlements,
              limits, and billing.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
