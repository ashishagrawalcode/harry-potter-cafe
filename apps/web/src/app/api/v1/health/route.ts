import { NextResponse } from "next/server";
import { healthResponseSchema } from "@harry-potter-cafe/contracts";

export async function GET() {
  const payload = healthResponseSchema.parse({
    status: "ok",
    service: "harry-potter-cafe-web",
    timestamp: new Date().toISOString(),
  });

  return NextResponse.json(payload, { status: 200 });
}
