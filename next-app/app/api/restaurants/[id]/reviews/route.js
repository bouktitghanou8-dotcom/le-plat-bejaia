import { NextResponse } from "next/server";
import { z } from "zod";
import { query, queryOne, withTransaction } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const Body = z.object({
  rating: z
    .number({ invalid_type_error: "La note doit être un nombre." })
    .int("La note doit être un entier.")
    .min(1, "La note doit être comprise entre 1 et 5.")
    .max(5, "La note doit être comprise entre 1 et 5."),
  comment: z
    .string()
    .max(1000, "Le commentaire ne peut pas dépasser 1000 caractères.")
    .optional()
    .nullable(),
});

function parseRestaurantId(raw) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n <= 0) return null;
  return n;
}

export async function GET(_req, ctx) {
  const { id } = await ctx.params;
  const restaurantId = parseRestaurantId(id);
  if (!restaurantId) {
    return NextResponse.json(
      { reviews: [], average: 0, count: 0 },
      { status: 200 }
    );
  }

  try {
    const restaurant = await queryOne(
      "SELECT id FROM restaurants WHERE id = ? AND is_active = 1",
      [restaurantId]
    );
    if (!restaurant) {
      return NextResponse.json(
        { message: "Restaurant introuvable." },
        { status: 404 }
      );
    }

    const rows = await query(
      `SELECT r.id, r.client_id, r.rating, r.comment, r.created_at,
              u.name AS client_name
         FROM reviews r
         JOIN users u ON u.id = r.client_id
        WHERE r.restaurant_id = ?
        ORDER BY r.created_at DESC
        LIMIT 50`,
      [restaurantId]
    );

    const stats = await queryOne(
      "SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 0) AS avg FROM reviews WHERE restaurant_id = ?",
      [restaurantId]
    );

    return NextResponse.json({
      reviews: rows,
      average: Number(stats?.avg || 0),
      count: Number(stats?.cnt || 0),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { message: "Erreur interne serveur." },
      { status: 500 }
    );
  }
}

export async function POST(req, ctx) {
  const { id } = await ctx.params;
  const restaurantId = parseRestaurantId(id);
  if (!restaurantId) {
    return NextResponse.json(
      { message: "Identifiant restaurant invalide." },
      { status: 400 }
    );
  }

  const { session, response } = await requireRole("client");
  if (response) return response;

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const firstIssue = parsed.error.issues?.[0]?.message;
    return NextResponse.json(
      { message: firstIssue || "Avis invalide." },
      { status: 400 }
    );
  }

  const { rating } = parsed.data;
  const comment = parsed.data.comment?.trim() || null;

  try {
    const result = await withTransaction(async (conn) => {
      const [restRows] = await conn.query(
        "SELECT id FROM restaurants WHERE id = ? AND is_active = 1",
        [restaurantId]
      );
      if (!restRows[0]) {
        const err = new Error("Restaurant introuvable.");
        err.status = 404;
        throw err;
      }

      const [existingRows] = await conn.query(
        "SELECT id FROM reviews WHERE client_id = ? AND restaurant_id = ? LIMIT 1",
        [session.id, restaurantId]
      );
      const existing = existingRows[0];

      if (existing) {
        await conn.query(
          "UPDATE reviews SET rating = ?, comment = ?, created_at = CURRENT_TIMESTAMP WHERE id = ?",
          [rating, comment, existing.id]
        );
        return { id: existing.id, updated: true };
      }

      const [insertResult] = await conn.query(
        "INSERT INTO reviews (client_id, restaurant_id, rating, comment) VALUES (?, ?, ?, ?)",
        [session.id, restaurantId, rating, comment]
      );
      return { id: insertResult.insertId, updated: false };
    });

    const created = await queryOne(
      "SELECT id, rating, comment, created_at FROM reviews WHERE id = ?",
      [result.id]
    );

    return NextResponse.json(
      {
        message: result.updated
          ? "Votre avis a été mis à jour."
          : "Avis enregistré. Merci pour votre retour !",
        review: created,
      },
      { status: result.updated ? 200 : 201 }
    );
  } catch (err) {
    if (err.status === 404) {
      return NextResponse.json({ message: err.message }, { status: 404 });
    }
    console.error(err);
    return NextResponse.json(
      { message: "Erreur lors de l'enregistrement de l'avis." },
      { status: 500 }
    );
  }
}
