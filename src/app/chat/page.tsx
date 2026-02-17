"use client";

import { useState, useRef, useEffect } from "react";
import {
  useMeteredEntitlement,
  useBooleanEntitlement,
} from "@kelviq/react-sdk";
import { UsageSidebar } from "@/components/usage-sidebar";
import { DEMO_CUSTOMER_ID, FEATURE_ID } from "@/lib/constants";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionTokens, setSessionTokens] = useState(0);
  const [localTokenOffset, setLocalTokenOffset] = useState(0);
  const [serverUsage, setServerUsage] = useState<number | null>(null);
  const [serverLimit, setServerLimit] = useState<number | null>(null);
  const [model, setModel] = useState("gpt-3.5-turbo");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Kelviq React SDK hooks — initial entitlement load
  const tokenEntitlement = useMeteredEntitlement(FEATURE_ID.AI_TOKENS);
  const gpt4Entitlement = useBooleanEntitlement(FEATURE_ID.GPT4_ACCESS);
  const prioritySpeed = useBooleanEntitlement(FEATURE_ID.PRIORITY_SPEED);
  const chatExport = useBooleanEntitlement(FEATURE_ID.CHAT_EXPORT);

  // Prefer server-confirmed values, fall back to React SDK initial load
  const baseUsage = serverUsage ?? (tokenEntitlement.data?.used ?? 0);
  const tokenUsage = baseUsage + localTokenOffset;
  const tokenLimit = serverLimit ?? (tokenEntitlement.data?.limit ?? 1000);
  const hasGpt4 = gpt4Entitlement.data?.hasAccess ?? false;
  const hasPriority = prioritySpeed.data?.hasAccess ?? false;
  const hasExport = chatExport.data?.hasAccess ?? false;

  async function reportUsage(tokens: number) {
    try {
      const res = await fetch("/api/usage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: DEMO_CUSTOMER_ID,
          featureId: FEATURE_ID.AI_TOKENS,
          value: tokens,
          behaviour: "DELTA",
        }),
      });
      const data = await res.json();
      // Update with real values from Kelviq, reset optimistic offset
      const ent = data.entitlements?.[0];
      if (ent) {
        setServerUsage(ent.currentUsage ?? 0);
        setServerLimit(ent.usageLimit ?? tokenLimit);
        setLocalTokenOffset(0);
      }
    } catch {
      // Usage reporting failed — optimistic offset stays
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: "user", content: input.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages, model }),
      });

      const data = await res.json();

      if (data.message) {
        setMessages([...newMessages, data.message]);
      }

      if (data.usage) {
        const tokens = data.usage.totalTokens;
        setSessionTokens((prev) => prev + tokens);
        // Update meter instantly, report to Kelviq in background
        setLocalTokenOffset((prev) => prev + tokens);
        reportUsage(tokens);
      }
    } catch {
      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content:
            "Sorry, something went wrong. Please check your configuration.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const atLimit = tokenLimit > 0 && tokenUsage >= tokenLimit;
  const isEntitlementsLoading =
    tokenEntitlement.isLoading || gpt4Entitlement.isLoading;

  return (
    <div className="flex h-[calc(100vh-3.5rem)]">
      {/* Chat area */}
      <div className="flex flex-1 flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="rounded-2xl bg-primary/10 p-4">
                <svg
                  className="h-8 w-8 text-primary"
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
              <h2 className="mt-4 text-xl font-semibold">
                AI Chat Playground
              </h2>
              <p className="mt-2 max-w-sm text-sm text-muted-foreground">
                Start a conversation. Every message uses tokens tracked in
                real-time by Kelviq.
              </p>
              {isEntitlementsLoading && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Loading entitlements...
                </p>
              )}
            </div>
          )}

          {messages.map((msg, i) => (
            <div
              key={i}
              className={`mb-4 flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[70%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="mb-4 flex justify-start">
              <div className="rounded-2xl bg-muted px-4 py-3">
                <div className="flex gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-border p-4">
          {atLimit && (
            <div className="mb-3 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
              You have reached your token limit.{" "}
              <a href="/pricing" className="font-semibold underline">
                Upgrade your plan
              </a>{" "}
              to continue.
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex gap-3">
            {/* Model selector */}
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="gpt-3.5-turbo">GPT-3.5</option>
              <option value="gpt-4" disabled={!hasGpt4}>
                GPT-4 {!hasGpt4 && "(Pro)"}
              </option>
            </select>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                atLimit ? "Token limit reached" : "Type a message..."
              }
              disabled={atLimit || loading}
              className="flex-1 rounded-lg border border-border bg-background px-4 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading || atLimit}
              className="rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      </div>

      {/* Sidebar */}
      <UsageSidebar
        tokenUsage={tokenUsage}
        tokenLimit={tokenLimit}
        messageCount={messages.filter((m) => m.role === "user").length}
        sessionTokens={sessionTokens}
        model={model}
        hasPriority={hasPriority}
        hasExport={hasExport}
        isLoading={isEntitlementsLoading}
      />
    </div>
  );
}
