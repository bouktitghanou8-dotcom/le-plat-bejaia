import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { response } = await requireRole("admin");
  if (response) return response;
  try {
    const sql = `
      SELECT o.id, o.client_id, o.restaurant_id, o.total_amount, o.status, o.created_at,
             u.name AS client_name, r.name AS restaurant_name
      FROM orders o
      JOIN users u ON u.id = o.client_id
      JOIN restaurants r ON r.id = o.restaurant_id
      ORDER BY o.created_at DESC
    `;
    const rows = await query(sql, []);
    return NextResponse.json(rows);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
