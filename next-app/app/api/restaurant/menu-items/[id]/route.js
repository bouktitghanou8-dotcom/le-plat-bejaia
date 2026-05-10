import { NextResponse } from "next/server";
import { z } from "zod";
import { exec, queryOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const Body = z.object({
  name: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  price: z.union([z.number(), z.string()]).nullable().optional(),
  category: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  is_available: z.union([z.boolean(), z.number(), z.string()]).optional(),
});

export async function PATCH(req, ctx) {
  const { session, response } = await requireRole("restaurateur");
  if (response) return response;
  const restaurantId = Number(session.restaurantId || 0);
  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json(
      { message: "Article introuvable." },
      { status: 404 }
    );
  }

  const item = await queryOne(
    "SELECT restaurant_id FROM menu_items WHERE id = ?",
    [numId]
  );
  if (!item || Number(item.restaurant_id) !== restaurantId) {
    return NextResponse.json(
      { message: "Modification non autorisée." },
      { status: 403 }
    );
  }

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Données invalides." },
      { status: 400 }
    );
  }
  const b = parsed.data;

  try {
    await exec(
      "UPDATE menu_items SET name = ?, description = ?, price = ?, category = ?, image_url = ?, is_available = ? WHERE id = ?",
      [
        b.name ?? null,
        b.description ?? null,
        Number(b.price ?? 0),
        b.category ?? "Plat",
        b.image_url ?? null,
        Number(Boolean(b.is_available)),
        numId,
      ]
    );
    return NextResponse.json({ message: "Article menu mis à jour." });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req, ctx) {
  const { session, response } = await requireRole("restaurateur");
  if (response) return response;
  const restaurantId = Number(session.restaurantId || 0);
  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json(
      { message: "Article introuvable." },
      { status: 404 }
    );
  }

  const item = await queryOne(
    "SELECT restaurant_id FROM menu_items WHERE id = ?",
    [numId]
  );
  if (!item) {
    return NextResponse.json(
      { message: "Article introuvable." },
      { status: 404 }
    );
  }
  if (Number(item.restaurant_id) !== restaurantId) {
    return NextResponse.json(
      { message: "Suppression non autorisée." },
      { status: 403 }
    );
  }

  try {
    await exec("DELETE FROM menu_items WHERE id = ?", [numId]);
    return NextResponse.json({ message: "Article supprimé." });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
