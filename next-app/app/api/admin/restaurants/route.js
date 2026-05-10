import { NextResponse } from "next/server";
import { z } from "zod";
import { exec, query } from "@/lib/db";
import { requireRole } from "@/lib/auth";

export async function GET() {
  const { response } = await requireRole("admin");
  if (response) return response;
  try {
    const rows = await query(
      "SELECT * FROM restaurants ORDER BY created_at DESC"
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
  category: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  delivery_fee: z.union([z.number(), z.string()]).nullable().optional(),
  image_url: z.string().nullable().optional(),
});

export async function POST(req) {
  const { response } = await requireRole("admin");
  if (response) return response;

  const parsed = CreateBody.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Nom du restaurant requis." },
      { status: 400 }
    );
  }
  const { name, category, description, delivery_fee, image_url } = parsed.data;

  try {
    const { insertId } = await exec(
      "INSERT INTO restaurants (name, category, description, delivery_fee, image_url, is_active) VALUES (?, ?, ?, ?, ?, 1)",
      [
        name,
        category ?? "Divers",
        description ?? null,
        Number(delivery_fee ?? 0),
        image_url ?? null,
      ]
    );
    return NextResponse.json(
      { id: insertId, message: "Restaurant créé." },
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
