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
    // Use the SDK's internal request method so it picks up
    // the correct base URL and auth from the sandbox environment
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
