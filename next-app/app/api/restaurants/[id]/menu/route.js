import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(_req, ctx) {
  const { id } = await ctx.params;
  const restaurantId = Number(id);
  if (!Number.isInteger(restaurantId) || restaurantId <= 0) {
    return NextResponse.json([], { status: 200 });
  }
  try {
    const rows = await query(
      "SELECT id, restaurant_id, name, description, price, category, image_url, is_available FROM menu_items WHERE restaurant_id = ? ORDER BY id DESC",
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
