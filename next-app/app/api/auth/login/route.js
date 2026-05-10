import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticate, signSession, setSessionCookie } from "@/lib/auth";

const Body = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Email et mot de passe requis." },
      { status: 400 }
    );
  }
  const user = await authenticate(parsed.data.email, parsed.data.password);
  if (!user) {
    return NextResponse.json(
      { message: "Identifiants invalides." },
      { status: 401 }
    );
  }
  const token = await signSession(user);
  await setSessionCookie(token);
  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      restaurant_id: user.restaurant_id,
    },
  });
}
