import { NextResponse } from "next/server";
import { z } from "zod";
import { exec } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const Body = z.object({
  role: z.enum(["admin", "restaurateur", "client"]),
  restaurantId: z.union([z.number(), z.string()]).nullable().optional(),
});

export async function PATCH(req, ctx) {
  const { response } = await requireRole("admin");
  if (response) return response;

  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json(
      { message: "Utilisateur introuvable." },
      { status: 404 }
    );
  }
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: "Rôle invalide." }, { status: 400 });
  }

  try {
    await exec(
      "UPDATE users SET role = ?, restaurant_id = ? WHERE id = ?",
      [parsed.data.role, parsed.data.restaurantId ?? null, numId]
    );
    return NextResponse.json({ message: "Rôle mis à jour." });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
