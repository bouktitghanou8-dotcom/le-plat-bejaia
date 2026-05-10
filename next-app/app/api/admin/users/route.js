import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { exec, query, queryOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { response } = await requireRole("admin");
  if (response) return response;
  try {
    const rows = await query(
      "SELECT id, name, email, phone, role, restaurant_id, created_at FROM users ORDER BY created_at DESC"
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
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().nullable().optional(),
  password: z.string().min(6, "Mot de passe minimum 6 caractères."),
  role: z.string(),
  restaurantId: z.union([z.number(), z.string()]).nullable().optional(),
});

export async function POST(req) {
  const { response } = await requireRole("admin");
  if (response) return response;

  const parsed = CreateBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message ||
          "Données utilisateur incomplètes.",
      },
      { status: 400 }
    );
  }
  const { name, email, phone, password, role, restaurantId } = parsed.data;

  if (!["admin", "restaurateur", "client"].includes(role)) {
    return NextResponse.json({ message: "Rôle invalide." }, { status: 400 });
  }
  if (role === "restaurateur" && !restaurantId) {
    return NextResponse.json(
      { message: "restaurantId requis pour un restaurateur." },
      { status: 400 }
    );
  }

  try {
    const existing = await queryOne("SELECT id FROM users WHERE email = ?", [
      email,
    ]);
    if (existing) {
      return NextResponse.json(
        { message: "Cet email existe déjà." },
        { status: 409 }
      );
    }

    const hash = await bcrypt.hash(password, 10);
    const { insertId } = await exec(
      "INSERT INTO users (name, email, phone, password_hash, role, restaurant_id) VALUES (?, ?, ?, ?, ?, ?)",
      [
        name,
        email,
        phone ?? null,
        hash,
        role,
        role === "restaurateur" ? restaurantId ?? null : null,
      ]
    );
    return NextResponse.json(
      { id: insertId, message: "Utilisateur créé." },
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
