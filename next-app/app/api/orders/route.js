import { NextResponse } from "next/server";
import { z } from "zod";
import { withTransaction } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const Body = z.object({
  restaurantId: z.number().int().positive(),
  items: z
    .array(
      z.object({
        menuItemId: z.number().int().positive(),
        quantity: z.number().int().positive().default(1),
      })
    )
    .min(1),
  deliveryAddress: z.string().nullable().optional(),
  paymentMethod: z.enum(["cash", "card"]).default("cash"),
});

export async function POST(req) {
  const { session, response } = await requireRole("client");
  if (response) return response;

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Commande invalide." },
      { status: 400 }
    );
  }

  try {
    const orderId = await withTransaction(async (conn) => {
      const prices = new Map();
      let total = 0;
      for (const it of parsed.data.items) {
        const [rows] = await conn.query(
          "SELECT id, price FROM menu_items WHERE id = ? AND restaurant_id = ? AND is_available = 1",
          [it.menuItemId, parsed.data.restaurantId]
        );
        const r = rows[0];
        if (!r) throw new Error("Article introuvable dans ce restaurant ou indisponible.");
        prices.set(it.menuItemId, Number(r.price));
        total += Number(r.price) * it.quantity;
      }

      const [orderResult] = await conn.query(
        "INSERT INTO orders (client_id, restaurant_id, total_amount, status, delivery_address, payment_method) VALUES (?, ?, ?, 'pending', ?, ?)",
        [
          session.id,
          parsed.data.restaurantId,
          total,
          parsed.data.deliveryAddress ?? null,
          parsed.data.paymentMethod,
        ]
      );
      const newId = orderResult.insertId;

      for (const it of parsed.data.items) {
        const unitPrice = prices.get(it.menuItemId);
        await conn.query(
          "INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
          [newId, it.menuItemId, it.quantity, unitPrice]
        );
      }

      return newId;
    });
    return NextResponse.json(
      { message: "Commande créée.", orderId },
      { status: 201 }
    );
  } catch (e) {
    return NextResponse.json(
      { message: e.message || "Erreur de création de commande." },
      { status: 400 }
    );
  }
}
