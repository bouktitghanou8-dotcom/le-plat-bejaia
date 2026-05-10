import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";

export async function POST() {
  const { response } = await requireRole("admin");
  if (response) return response;
  return NextResponse.json(
    { message: "Seul le restaurateur peut ajouter des plats." },
    { status: 403 }
  );
}
