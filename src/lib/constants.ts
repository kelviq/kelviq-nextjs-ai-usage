export const DEMO_CUSTOMER_ID =
  process.env.NEXT_PUBLIC_DEMO_CUSTOMER_ID || "demo_customer_001";

// Feature IDs matching Kelviq dashboard config
export const FEATURE_ID = {
  AI_TOKENS: "ai-tokens-month",
  GPT4_ACCESS: "gpt-4-model-access",
  GPT35_ACCESS: "gpt-3-5-model-access",
  BASIC_CHAT: "basic-chat-interface",
  PRIORITY_SPEED: "priority-response-speed",
  CHAT_EXPORT: "chat-history-export",
} as const;

export const PLANS = [
  {
    name: "Free",
    identifier: "free",
    price: "$0",
    period: "forever",
    description: "Try out AI with basic access",
    features: [
      { label: "500 AI tokens / month", featureId: FEATURE_ID.AI_TOKENS },
      { label: "GPT-3.5 model access", featureId: FEATURE_ID.GPT35_ACCESS },
      { label: "Basic chat interface", featureId: FEATURE_ID.BASIC_CHAT },
    ],
    highlighted: false,
  },
  {
    name: "Pro",
    identifier: "pro",
    price: "$29",
    period: "/ month",
    description: "For power users who need more",
    features: [
      { label: "10,000 AI tokens / month", featureId: FEATURE_ID.AI_TOKENS },
      { label: "GPT-4 model access", featureId: FEATURE_ID.GPT4_ACCESS },
      { label: "Priority response speed", featureId: FEATURE_ID.PRIORITY_SPEED },
      { label: "Chat history export", featureId: FEATURE_ID.CHAT_EXPORT },
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    identifier: "enterprise",
    price: "$99",
    period: "/ month",
    description: "Unlimited power for teams",
    features: [
      { label: "500,000 AI tokens / month", featureId: FEATURE_ID.AI_TOKENS },
      { label: "GPT-4 model access", featureId: FEATURE_ID.GPT4_ACCESS },
      { label: "Priority response speed", featureId: FEATURE_ID.PRIORITY_SPEED },
      { label: "Chat history export", featureId: FEATURE_ID.CHAT_EXPORT },
    ],
    highlighted: false,
  },
] as const;
