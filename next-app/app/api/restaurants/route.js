import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "").trim();

  const params = [];
  const filters = ["r.is_active = 1"];
  if (q) {
    filters.push("(r.name LIKE ? OR r.description LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  if (category) {
    filters.push("r.category = ?");
    params.push(category);
  }

  const sql = `
    SELECT r.*, COALESCE(AVG(rv.rating), 0) AS avg_rating, COUNT(rv.id) AS reviews_count
    FROM restaurants r
    LEFT JOIN reviews rv ON rv.restaurant_id = r.id
    WHERE ${filters.join(" AND ")}
    GROUP BY r.id
    ORDER BY avg_rating DESC, r.created_at DESC
  `;

  try {
    const rows = await query(sql, params);
    return NextResponse.json(rows);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
