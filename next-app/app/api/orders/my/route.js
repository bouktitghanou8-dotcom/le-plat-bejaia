import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { session, response } = await requireRole("client");
  if (response) return response;
  try {
    const rows = await query(
      `SELECT o.id, o.total_amount, o.status, o.created_at, r.name AS restaurant_name
       FROM orders o
       JOIN restaurants r ON r.id = o.restaurant_id
       WHERE o.client_id = ?
       ORDER BY o.created_at DESC`,
      [session.id]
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
