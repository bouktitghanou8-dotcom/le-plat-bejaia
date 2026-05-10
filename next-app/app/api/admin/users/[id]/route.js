import { NextResponse } from "next/server";
import { exec } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function DELETE(_req, ctx) {
  const { session, response } = await requireRole("admin");
  if (response) return response;

  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json(
      { message: "Utilisateur introuvable." },
      { status: 404 }
    );
  }

  if (numId === 1) {
    return NextResponse.json(
      { message: "Le compte Super Admin ne peut pas être supprimé." },
      { status: 403 }
    );
  }

  if (numId === Number(session.id)) {
    return NextResponse.json(
      { message: "Vous ne pouvez pas supprimer votre propre compte." },
      { status: 409 }
    );
  }

  try {
    const { affectedRows } = await exec("DELETE FROM users WHERE id = ?", [
      numId,
    ]);
    if (!affectedRows) {
      return NextResponse.json(
        { message: "Utilisateur introuvable." },
        { status: 404 }
      );
    }
    return NextResponse.json({ message: "Utilisateur supprimé." });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
