import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET manquant — définir dans .env.local");
}
const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);
const COOKIE = process.env.SESSION_COOKIE_NAME || "lpb_session";
const VALID_ROLES = new Set(["admin", "restaurateur", "client"]);

const ROLE_GATES = [
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/restaurateur", roles: ["restaurateur"] },
  { prefix: "/dashboard", roles: ["client"] },
  { prefix: "/panier", roles: ["client"] },
  { prefix: "/paiement", roles: ["client"] },
  { prefix: "/historique", roles: ["client"] },
  { prefix: "/profil", roles: ["client"] },
  { prefix: "/avis", roles: ["client"] },
  { prefix: "/suivi", roles: ["client"] },
  { prefix: "/confirmation", roles: ["client"] },
];

function homeForRole(role) {
  if (role === "admin") return "/admin";
  if (role === "restaurateur") return "/restaurateur";
  if (role === "client") return "/dashboard";
  return "/";
}

export async function proxy(req) {
  const path = req.nextUrl.pathname;
  const gate = ROLE_GATES.find(
    (g) => path === g.prefix || path.startsWith(g.prefix + "/")
  );
  if (!gate) return NextResponse.next();

  const token = req.cookies.get(COOKIE)?.value;
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = "/connexion";
    url.searchParams.set("from", path);
    return NextResponse.redirect(url);
  }

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (!VALID_ROLES.has(payload.role)) {
      const url = req.nextUrl.clone();
      url.pathname = "/connexion";
      return NextResponse.redirect(url);
    }
    if (!gate.roles.includes(payload.role)) {
      return NextResponse.redirect(new URL(homeForRole(payload.role), req.url));
    }
    return NextResponse.next();
  } catch {
    const url = req.nextUrl.clone();
    url.pathname = "/connexion";
    return NextResponse.redirect(url);
  }
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/restaurateur/:path*",
    "/dashboard/:path*",
    "/panier/:path*",
    "/paiement/:path*",
    "/historique/:path*",
    "/profil/:path*",
    "/avis/:path*",
    "/suivi/:path*",
    "/confirmation/:path*",
  ],
};
