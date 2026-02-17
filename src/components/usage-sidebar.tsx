"use client";

interface UsageSidebarProps {
  tokenUsage: number;
  tokenLimit: number;
  messageCount: number;
  sessionTokens: number;
  model: string;
  hasPriority: boolean;
  hasExport: boolean;
  isLoading: boolean;
}

export function UsageSidebar({
  tokenUsage,
  tokenLimit,
  messageCount,
  sessionTokens,
  model,
  hasPriority,
  hasExport,
  isLoading,
}: UsageSidebarProps) {
  const usagePercent = tokenLimit > 0 ? (tokenUsage / tokenLimit) * 100 : 0;
  const remaining = Math.max(0, tokenLimit - tokenUsage);

  const barColor =
    usagePercent > 90
      ? "bg-red-500"
      : usagePercent > 70
        ? "bg-amber-500"
        : "bg-primary";

  return (
    <aside className="flex w-72 shrink-0 flex-col gap-5 border-l border-border bg-muted/50 p-5">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        Usage
      </h2>

      {/* Token usage meter */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-medium">AI Tokens</span>
          {isLoading ? (
            <span className="text-xs text-muted-foreground">Loading...</span>
          ) : (
            <span className="text-xs text-muted-foreground">
              {tokenUsage.toLocaleString()} / {tokenLimit.toLocaleString()}
            </span>
          )}
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-border">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${Math.min(100, usagePercent)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>{remaining.toLocaleString()} remaining</span>
          <span>{usagePercent.toFixed(1)}%</span>
        </div>
        {usagePercent > 90 && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            Approaching limit — upgrade for more tokens
          </p>
        )}
      </div>

      {/* Session stats */}
      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          This Session
        </h3>
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Messages</span>
          <span className="text-sm font-medium">{messageCount}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Tokens used</span>
          <span className="text-sm font-medium">
            {sessionTokens.toLocaleString()}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-sm text-muted-foreground">Model</span>
          <span className="text-sm font-medium">{model}</span>
        </div>
      </div>

      {/* Entitlements status */}
      <div className="flex flex-col gap-3 border-t border-border pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Entitlements
        </h3>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Priority speed</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              hasPriority
                ? "bg-green-100 text-green-700"
                : "bg-zinc-100 text-zinc-500"
            }`}
          >
            {hasPriority ? "Active" : "Locked"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Chat export</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
              hasExport
                ? "bg-green-100 text-green-700"
                : "bg-zinc-100 text-zinc-500"
            }`}
          >
            {hasExport ? "Active" : "Locked"}
          </span>
        </div>
      </div>

      {/* Kelviq branding */}
      <div className="mt-auto rounded-lg border border-border bg-background p-4">
        <p className="text-xs text-muted-foreground">
          Usage metering and billing powered by{" "}
          <span className="font-semibold text-primary">Kelviq</span>
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Real-time token tracking with automatic entitlement enforcement.
        </p>
      </div>
    </aside>
  );
}
