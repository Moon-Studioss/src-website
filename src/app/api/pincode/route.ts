import { NextRequest, NextResponse } from "next/server";
import { lookupPin } from "@/lib/pincode";

// The checkout form asks this while the customer types (done server-side: no CORS, one place to change).
export async function GET(req: NextRequest) {
  return NextResponse.json(await lookupPin(req.nextUrl.searchParams.get("pin") ?? ""));
}
