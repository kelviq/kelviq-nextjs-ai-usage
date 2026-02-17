"use client";

import { KelviqProvider } from "@kelviq/react-sdk";
import { DEMO_CUSTOMER_ID } from "@/lib/constants";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <KelviqProvider
      customerId={DEMO_CUSTOMER_ID}
      accessToken={process.env.NEXT_PUBLIC_KELVIQ_CLIENT_KEY!}
      apiUrl={process.env.NEXT_PUBLIC_KELVIQ_EDGE_URL!}
    >
      {children}
    </KelviqProvider>
  );
}
