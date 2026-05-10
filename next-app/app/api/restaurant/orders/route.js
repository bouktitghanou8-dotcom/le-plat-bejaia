import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { session, response } = await requireRole("restaurateur");
  if (response) return response;
  const restaurantId = Number(session.restaurantId || 0);
  try {
    const rows = await query(
      `SELECT o.id, o.total_amount, o.status, o.delivery_address, o.payment_method, o.created_at,
              u.name AS client_name, u.phone AS client_phone
       FROM orders o
       JOIN users u ON u.id = o.client_id
       WHERE o.restaurant_id = ?
       ORDER BY o.created_at DESC`,
      [restaurantId]
    );
    return NextResponse.json(rows);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
