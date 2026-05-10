import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { getSession } from "@/lib/auth";
import { findUserById, findUserByEmail } from "@/lib/queries";
import { query, queryOne } from "@/lib/db";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ user: null }, { status: 401 });
  const user = await findUserById(s.id);
  return NextResponse.json({ user });
}

const PatchBody = z.object({
  name: z.string().trim().min(2, "Le nom doit faire au moins 2 caractères.").max(120).optional(),
  email: z.string().trim().email("Adresse email invalide.").max(150).optional(),
  phone: z
    .string()
    .trim()
    .max(40)
    .regex(/^[0-9+\s().-]*$/, "Numéro de téléphone invalide.")
    .optional()
    .or(z.literal("")),
  avatar_url: z.string().nullable().optional(),
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(6, "Le nouveau mot de passe doit faire au moins 6 caractères.")
    .max(200)
    .optional(),
});

export async function PATCH(req) {
  const s = await getSession();
  if (!s) return NextResponse.json({ message: "Non authentifié." }, { status: 401 });

  const parsed = PatchBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return NextResponse.json(
      { message: first?.message || "Données invalides." },
      { status: 400 }
    );
  }

  const { name, email, phone, avatar_url, currentPassword, newPassword } = parsed.data;

  if (email) {
    const existing = await findUserByEmail(email);
    if (existing && existing.id !== s.id) {
      return NextResponse.json(
        { message: "Cet email est déjà utilisé par un autre compte." },
        { status: 409 }
      );
    }
  }

  const fields = [];
  const values = [];
  if (name !== undefined) {
    fields.push("name = ?");
    values.push(name);
  }
  if (email !== undefined) {
    fields.push("email = ?");
    values.push(email);
  }
  if (phone !== undefined) {
    fields.push("phone = ?");
    values.push(phone === "" ? null : phone);
  }
  if (avatar_url !== undefined) {
    fields.push("avatar_url = ?");
    values.push(avatar_url || null);
  }

  if (newPassword) {
    if (!currentPassword) {
      return NextResponse.json(
        { message: "Veuillez saisir votre mot de passe actuel." },
        { status: 400 }
      );
    }
    const row = await queryOne(
      "SELECT password_hash FROM users WHERE id = ?",
      [s.id]
    );
    const ok = row
      ? await bcrypt.compare(currentPassword, row.password_hash)
      : false;
    if (!ok) {
      return NextResponse.json(
        { message: "Mot de passe actuel incorrect." },
        { status: 400 }
      );
    }
    const hash = await bcrypt.hash(newPassword, 10);
    fields.push("password_hash = ?");
    values.push(hash);
  }

  if (fields.length === 0) {
    return NextResponse.json({ message: "Aucun champ à mettre à jour." }, { status: 400 });
  }

  values.push(s.id);
  await query(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`, values);

  const user = await findUserById(s.id);
  return NextResponse.json({ user, message: "Profil mis à jour." });
}
