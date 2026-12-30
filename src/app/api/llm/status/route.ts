import { NextRequest, NextResponse } from "next/server"
import { statusLlm } from "@/lib/llm"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  return NextResponse.json(await statusLlm(request.nextUrl.searchParams.get("testar") === "true"))
}
