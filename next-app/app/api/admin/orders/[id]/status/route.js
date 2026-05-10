import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";

// Le suivi des commandes (changement de statut) est désormais géré
// uniquement par le restaurateur via /api/restaurant/orders/[id]/status.
// Cette route est conservée pour compatibilité et renvoie 403 pour l'admin.
export async function PATCH(_req, ctx) {
  const { session, response } = await requireRole("admin");
  if (response) return response;

  // Consommer params (Promise dans Next 16) pour éviter les warnings
  await ctx.params;

  return NextResponse.json(
    {
      message: "Le suivi des commandes est géré par le restaurateur.",
    },
    { status: 403 }
  );
}
