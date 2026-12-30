import { NextResponse } from "next/server"
import { prisma } from "@/lib/db"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await prisma.company.count()
    return NextResponse.json({ status: "ok" })
  } catch (err) {
    console.error("Banco indisponível:", err)
    return NextResponse.json({ status: "erro" }, { status: 503 })
  }
}
