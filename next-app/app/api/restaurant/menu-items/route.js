import { NextResponse } from "next/server";
import { z } from "zod";
import { exec, query } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { session, response } = await requireRole("restaurateur");
  if (response) return response;
  const restaurantId = Number(session.restaurantId || 0);
  try {
    const rows = await query(
      "SELECT id, restaurant_id, name, description, price, category, image_url, is_available, created_at FROM menu_items WHERE restaurant_id = ? ORDER BY created_at DESC",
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

const CreateBody = z.object({
  name: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  price: z.union([z.number(), z.string()]).nullable().optional(),
  category: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
});

export async function POST(req) {
  const { session, response } = await requireRole("restaurateur");
  if (response) return response;
  const restaurantId = Number(session.restaurantId || 0);
  if (!restaurantId) {
    return NextResponse.json(
      { message: "Aucun restaurant lié à ce compte." },
      { status: 400 }
    );
  }

  const parsed = CreateBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Nom et prix requis." },
      { status: 400 }
    );
  }
  const { name, description, price, category, image_url } = parsed.data;
  if (!name || price === null || price === undefined || price === "") {
    return NextResponse.json(
      { message: "Nom et prix requis." },
      { status: 400 }
    );
  }

  try {
    const { insertId } = await exec(
      "INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, is_available) VALUES (?, ?, ?, ?, ?, ?, 1)",
      [
        restaurantId,
        name,
        description ?? null,
        Number(price),
        category ?? "Plat",
        image_url ?? null,
      ]
    );
    return NextResponse.json(
      { id: insertId, message: "Article ajouté au menu." },
      { status: 201 }
    );
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
