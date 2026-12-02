import { NextResponse } from "next/server";
import { getCartLines } from "@/lib/catalog";

export async function POST(req: Request) {
  let ids: number[] = [];
  try {
    const body = (await req.json()) as { ids?: unknown };
    if (Array.isArray(body.ids)) ids = body.ids.map(Number).filter(Number.isInteger);
  } catch {
    return NextResponse.json({ lines: [] }, { status: 400 });
  }
  const lines = await getCartLines(ids);
  return NextResponse.json({ lines }, { headers: { "Cache-Control": "no-store" } });
}
