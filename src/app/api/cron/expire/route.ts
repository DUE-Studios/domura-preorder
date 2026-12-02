import { NextResponse } from "next/server";
import { expireOverdueOrders } from "@/lib/orders";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const expired = await expireOverdueOrders();
  return NextResponse.json({ expired });
}
