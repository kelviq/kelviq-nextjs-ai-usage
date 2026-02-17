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
