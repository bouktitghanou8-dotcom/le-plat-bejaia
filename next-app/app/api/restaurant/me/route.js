import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { session, response } = await requireRole("restaurateur");
  if (response) return response;
  const restaurantId = Number(session.restaurantId || 0);
  if (!restaurantId) {
    return NextResponse.json(
      { message: "Aucun restaurant lié à ce compte." },
      { status: 400 }
    );
  }
  try {
    const row = await queryOne("SELECT * FROM restaurants WHERE id = ?", [
      restaurantId,
    ]);
    if (!row) {
      return NextResponse.json(
        { message: "Restaurant introuvable." },
        { status: 404 }
      );
    }
    return NextResponse.json(row);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
