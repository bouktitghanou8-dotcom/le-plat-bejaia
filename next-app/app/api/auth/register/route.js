import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { exec, queryOne } from "@/lib/db";
import { signSession, setSessionCookie } from "@/lib/auth";

const Body = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().nullable().optional(),
  password: z.string().min(6, "Mot de passe minimum 6 caractères."),
});

export async function POST(req) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      {
        message:
          parsed.error.issues[0]?.message ||
          "Nom, email et mot de passe requis.",
      },
      { status: 400 }
    );
  }
  const { name, email, phone, password } = parsed.data;

  const existing = await queryOne("SELECT id FROM users WHERE email = ?", [
    email,
  ]);
  if (existing) {
    return NextResponse.json(
      {
        message:
          "Impossible de créer ce compte avec ces informations. Si vous avez déjà un compte, connectez-vous.",
      },
      { status: 400 }
    );
  }

  const hash = await bcrypt.hash(password, 10);
  const { insertId } = await exec(
    "INSERT INTO users (name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, 'client')",
    [name, email, phone ?? null, hash]
  );

  const user = await queryOne(
    "SELECT id, name, email, phone, role, restaurant_id FROM users WHERE id = ?",
    [insertId]
  );
  const token = await signSession(user);
  await setSessionCookie(token);
  return NextResponse.json({ user }, { status: 201 });
}
