import { NextResponse } from "next/server";
import { getServiceHealth } from "@/lib/server/llm";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    services: getServiceHealth(),
  });
}
