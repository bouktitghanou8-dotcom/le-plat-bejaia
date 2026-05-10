import { NextResponse } from "next/server";
import { z } from "zod";
import { exec } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const Body = z.object({
  name: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  delivery_fee: z.union([z.number(), z.string()]).nullable().optional(),
  image_url: z.string().nullable().optional(),
  is_active: z.union([z.boolean(), z.number(), z.string()]).optional(),
});

export async function PATCH(req, ctx) {
  const { response } = await requireRole("admin");
  if (response) return response;

  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json(
      { message: "Restaurant introuvable." },
      { status: 404 }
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
      "UPDATE restaurants SET name = ?, category = ?, description = ?, delivery_fee = ?, image_url = ?, is_active = ? WHERE id = ?",
      [
        b.name ?? null,
        b.category ?? null,
        b.description ?? null,
        Number(b.delivery_fee ?? 0),
        b.image_url ?? null,
        Number(Boolean(b.is_active)),
        numId,
      ]
    );
    return NextResponse.json({ message: "Restaurant mis à jour." });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req, ctx) {
  const { response } = await requireRole("admin");
  if (response) return response;

  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json(
      { message: "Restaurant introuvable." },
      { status: 404 }
    );
  }

  try {
    const { affectedRows } = await exec(
      "DELETE FROM restaurants WHERE id = ?",
      [numId]
    );
    if (!affectedRows) {
      return NextResponse.json(
        { message: "Restaurant introuvable." },
        { status: 404 }
      );
    }
    return NextResponse.json({ message: "Restaurant supprimé." });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
