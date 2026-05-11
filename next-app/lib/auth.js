import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { findUserByEmail } from "@/lib/queries";

const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET manquant — définir dans .env.local");
  }
  return new TextEncoder().encode(process.env.JWT_SECRET);
};
const JWT_SECRET = getJwtSecret();
const COOKIE = process.env.SESSION_COOKIE_NAME || "lpb_session";
const VALID_ROLES = new Set(["admin", "restaurateur", "client"]);
const DUMMY_HASH =
  "$2a$10$CwTycUXWue0Thq9StjUM0uJ8.x8VhM0n3xQKjUwQZ7nQO3eYx0GzS";

export async function signSession(user) {
  return new SignJWT({
    id: user.id,
    role: user.role,
    restaurantId: user.restaurant_id ?? null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(process.env.JWT_EXPIRES_IN || "7d")
    .sign(JWT_SECRET);
}

export async function verifySession(token) {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    if (!VALID_ROLES.has(payload.role)) return null;
    return {
      id: Number(payload.id),
      role: payload.role,
      restaurantId:
        payload.restaurantId == null ? null : Number(payload.restaurantId),
    };
  } catch {
    return null;
  }
}

export async function getSession() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function setSessionCookie(token) {
  const c = await cookies();
  c.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const c = await cookies();
  c.delete(COOKIE);
}

export async function authenticate(email, password) {
  const user = await findUserByEmail(email);
  const hash = user?.password_hash ?? DUMMY_HASH;
  const ok = await bcrypt.compare(password, hash);
  if (!user || !ok) return null;
  return user;
}

export async function requireRole(...roles) {
  const c = await cookies();
  const token = c.get(COOKIE)?.value;
  if (!token) {
    return {
      session: null,
      response: NextResponse.json(
        { message: "Token manquant." },
        { status: 401 }
      ),
    };
  }
  const session = await verifySession(token);
  if (!session) {
    return {
      session: null,
      response: NextResponse.json(
        { message: "Token invalide." },
        { status: 401 }
      ),
    };
  }
  if (roles.length && !roles.includes(session.role)) {
    return {
      session: null,
      response: NextResponse.json(
        { message: "Accès refusé." },
        { status: 403 }
      ),
    };
  }
  return { session, response: null };
}
