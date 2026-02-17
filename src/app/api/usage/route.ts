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

    // 2. Fetch the latest entitlement for this feature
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
