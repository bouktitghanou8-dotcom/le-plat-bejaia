import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { response } = await requireRole("admin");
  if (response) return response;
  try {
    const clients = await queryOne(
      "SELECT COUNT(*) AS count FROM users WHERE role = 'client'"
    );
    const restaurants = await queryOne(
      "SELECT COUNT(*) AS count FROM restaurants"
    );
    const orders = await queryOne("SELECT COUNT(*) AS count FROM orders");
    const revenue = await queryOne(
      "SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE status <> 'cancelled'"
    );
    return NextResponse.json({
      clients: clients.count,
      restaurants: restaurants.count,
      orders: orders.count,
      revenue: revenue.total,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
