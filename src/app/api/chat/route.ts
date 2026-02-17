import { NextRequest, NextResponse } from "next/server";

const MOCK_RESPONSES: Record<string, string[]> = {
  greeting: [
    "Hello! I'm your AI assistant. I can help you with questions, writing, analysis, and more. What would you like to explore today?",
    "Hi there! Ready to help. I can assist with coding, creative writing, data analysis, or general questions. What's on your mind?",
  ],
  coding: [
    "Here's a clean approach to that problem:\n\n```typescript\nfunction processData(items: Item[]) {\n  return items\n    .filter(item => item.active)\n    .map(item => ({\n      ...item,\n      score: calculateScore(item)\n    }))\n    .sort((a, b) => b.score - a.score);\n}\n```\n\nThis uses method chaining for readability — filter first, then transform, then sort. Each step is clear and testable.",
    "Great question! For that, I'd recommend using a reducer pattern:\n\n```typescript\nconst result = data.reduce((acc, curr) => {\n  const key = curr.category;\n  acc[key] = (acc[key] || 0) + curr.value;\n  return acc;\n}, {} as Record<string, number>);\n```\n\nThis groups and sums in a single pass — O(n) time complexity.",
  ],
  analysis: [
    "Based on the data you've described, there are three key insights:\n\n1. **Growth trend**: The 23% month-over-month increase suggests strong product-market fit in your target segment.\n\n2. **Retention signal**: Users who engage within the first 48 hours show 3.2x higher 30-day retention — this points to an activation bottleneck worth addressing.\n\n3. **Revenue opportunity**: Your power users (top 10%) account for 64% of usage. A tiered pricing model with usage-based billing would better capture this value.\n\nWant me to dig deeper into any of these?",
    "Let me break this down:\n\n**What the numbers say:**\n- Conversion rate is 4.2%, which is above the SaaS average of 3.0%\n- However, time-to-value is 7 days — reducing this to under 3 days could lift conversion by 30-40%\n\n**Recommendation:** Focus on the onboarding flow. The data shows a clear drop-off between signup and first meaningful action. A guided setup wizard with pre-built templates would reduce friction significantly.",
  ],
  general: [
    "That's an interesting question. Let me think through it systematically.\n\nThe key factors to consider are:\n- **Scale**: How does this need to perform at 10x your current volume?\n- **Maintainability**: Will your team be able to iterate on this quickly?\n- **Cost**: What's the total cost of ownership including infrastructure and engineering time?\n\nIn my experience, the best approach is to start simple, measure everything, and optimize based on real bottlenecks rather than anticipated ones. Premature optimization is one of the most expensive mistakes in software.",
    "There are a few ways to approach this, but here's what I'd recommend:\n\nStart with the simplest solution that works. Build a prototype, test it with real users, and iterate based on feedback. The biggest risk isn't technical — it's building the wrong thing.\n\nSpecifically for your case, I'd suggest:\n1. Define clear success metrics upfront\n2. Ship an MVP within 2 weeks\n3. Instrument everything with usage analytics\n4. Let the data guide your next iteration\n\nShall I help you plan the implementation?",
  ],
};

function classifyMessage(message: string): string {
  const lower = message.toLowerCase();
  if (/^(hi|hello|hey|howdy|greetings|what can you)/.test(lower)) return "greeting";
  if (/code|function|api|bug|error|typescript|javascript|program|implement/.test(lower)) return "coding";
  if (/data|analy|metric|number|growth|revenue|conversion|trend|report/.test(lower)) return "analysis";
  return "general";
}

function estimateTokens(text: string): number {
  // Rough approximation: ~4 characters per token
  return Math.ceil(text.length / 4);
}

export async function POST(request: NextRequest) {
  const { messages } = await request.json();
  const lastMessage = messages[messages.length - 1]?.content || "";

  const category = classifyMessage(lastMessage);
  const responses = MOCK_RESPONSES[category] || MOCK_RESPONSES.general;
  const response = responses[Math.floor(Math.random() * responses.length)];

  const promptTokens = estimateTokens(
    messages.map((m: { content: string }) => m.content).join(" ")
  );
  const completionTokens = estimateTokens(response);

  // Simulate a small delay for realism
  await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 1000));

  return NextResponse.json({
    message: { role: "assistant", content: response },
    usage: {
      promptTokens,
      completionTokens,
      totalTokens: promptTokens + completionTokens,
    },
  });
}
