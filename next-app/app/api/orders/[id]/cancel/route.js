import { NextResponse } from "next/server";
import { exec, queryOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const CANCELABLE_STATUSES = new Set(["pending", "confirmed", "preparing"]);

export async function PATCH(_req, ctx) {
  const { session, response } = await requireRole("client");
  if (response) return response;

  const { id } = await ctx.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json(
      { message: "Commande introuvable." },
      { status: 404 }
    );
  }

  const order = await queryOne(
    "SELECT id, client_id, status FROM orders WHERE id = ?",
    [orderId]
  );
  if (!order) {
    return NextResponse.json(
      { message: "Commande introuvable." },
      { status: 404 }
    );
  }
  if (Number(order.client_id) !== Number(session.id)) {
    return NextResponse.json(
      { message: "Vous ne pouvez annuler que vos propres commandes." },
      { status: 403 }
    );
  }
  if (!CANCELABLE_STATUSES.has(order.status)) {
    return NextResponse.json(
      {
        message:
          "Cette commande ne peut plus être annulée à ce stade. Contactez le restaurant.",
      },
      { status: 409 }
    );
  }

  const { affectedRows } = await exec(
    "UPDATE orders SET status = 'cancelled' WHERE id = ? AND client_id = ?",
    [orderId, session.id]
  );
  if (!affectedRows) {
    return NextResponse.json(
      { message: "Annulation impossible." },
      { status: 500 }
    );
  }
  return NextResponse.json({ message: "Commande annulée.", status: "cancelled" });
}
