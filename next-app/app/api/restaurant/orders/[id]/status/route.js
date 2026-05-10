import { NextResponse } from "next/server";
import { z } from "zod";
import { exec, queryOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

// Statuts ENUM tels que définis dans backend/sql/schema.sql
const ALLOWED = [
  "pending",
  "confirmed",
  "preparing",
  "on_the_way",
  "delivered",
  "cancelled",
];

const Body = z.object({
  status: z.enum(ALLOWED),
});

export async function PATCH(req, ctx) {
  const { session, response } = await requireRole("restaurateur");
  if (response) return response;

  const { id } = await ctx.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    return NextResponse.json(
      { message: "Commande introuvable." },
      { status: 404 }
    );
  }

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: "Statut invalide." }, { status: 400 });
  }

  const restaurantId = Number(session.restaurantId || 0);
  if (!restaurantId) {
    return NextResponse.json(
      { message: "Aucun restaurant lié à ce compte." },
      { status: 403 }
    );
  }

  const order = await queryOne(
    "SELECT restaurant_id, status FROM orders WHERE id = ?",
    [numId]
  );
  if (!order) {
    return NextResponse.json(
      { message: "Commande introuvable." },
      { status: 404 }
    );
  }
  if (Number(order.restaurant_id) !== restaurantId) {
    return NextResponse.json(
      { message: "Vous ne pouvez pas modifier cette commande." },
      { status: 403 }
    );
  }

  const TERMINAL = new Set(["delivered", "cancelled"]);
  if (TERMINAL.has(order.status) && parsed.data.status !== order.status) {
    return NextResponse.json(
      {
        message:
          order.status === "delivered"
            ? "Impossible de modifier : la commande est déjà livrée."
            : "Impossible de modifier : la commande est déjà annulée.",
      },
      { status: 409 }
    );
  }

  if (
    parsed.data.status === "cancelled" &&
    order.status === "on_the_way"
  ) {
    return NextResponse.json(
      {
        message:
          "Impossible d'annuler : la commande est en cours de livraison.",
      },
      { status: 409 }
    );
  }

  try {
    await exec("UPDATE orders SET status = ? WHERE id = ?", [
      parsed.data.status,
      numId,
    ]);
    return NextResponse.json({ message: "Statut commande mis à jour." });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}
