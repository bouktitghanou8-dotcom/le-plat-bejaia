# Agent 04 — Authentification

> **Décisions verrouillées** : JS, **cookie httpOnly** (`SameSite=Lax`,
> `Secure` en prod), JWT signé avec `jose`, session 7 jours.

## Rôle

Implémenter l'authentification JWT avec rôles (`admin`,
`restaurateur`, `client`), exposer un middleware Next.js qui protège
les sections privées, et fournir des helpers serveur (`getSession`,
`requireRole`) consommés par les Route Handlers et les Server
Components.

## Inputs

- Schéma `users` (rôles, `password_hash` bcryptjs).
- Pool MySQL et `findUserByEmail`/`findUserById` (Agent 03).
- Bug latent à corriger : [`backend/server.js:370`](../../backend/server.js#L370)
  teste `role === "restaurant"` au lieu de `"restaurateur"`. Décision :
  **corriger** au portage et documenter dans le PR cutover.

## Outputs

- `next-app/lib/auth.js` : signature/vérification JWT, helpers session.
- `next-app/middleware.js` : gating des routes par rôle (Edge runtime).
- `next-app/app/api/auth/login/route.js`
- `next-app/app/api/auth/register/route.js`
- `next-app/app/api/auth/logout/route.js`
- `next-app/app/api/auth/me/route.js`

## Étapes

### 1. `lib/auth.js`

```js
import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { findUserByEmail } from "@/lib/queries";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "change_me_please"
);
const COOKIE = process.env.SESSION_COOKIE_NAME || "lpb_session";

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
    return {
      id: Number(payload.id),
      role: payload.role,
      restaurantId: payload.restaurantId == null ? null : Number(payload.restaurantId),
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
    maxAge: 60 * 60 * 24 * 7, // 7 jours
  });
}

export async function clearSessionCookie() {
  const c = await cookies();
  c.delete(COOKIE);
}

export async function authenticate(email, password) {
  const user = await findUserByEmail(email);
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return null;
  return user;
}

export async function requireRole(...roles) {
  const session = await getSession();
  if (!session || !roles.includes(session.role)) return null;
  return session;
}
```

> `jose` fonctionne en runtime Node **et** Edge — même code dans
> `lib/auth.js` (Node) et `middleware.js` (Edge).

### 2. `middleware.js` (racine `next-app/`)

```js
import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "change_me_please"
);
const COOKIE = process.env.SESSION_COOKIE_NAME || "lpb_session";

const ROLE_GATES = [
  { prefix: "/admin",         roles: ["admin"] },
  { prefix: "/restaurateur",  roles: ["restaurateur"] },
  { prefix: "/dashboard",     roles: ["client"] },
  { prefix: "/panier",        roles: ["client"] },
  { prefix: "/paiement",      roles: ["client"] },
  { prefix: "/historique",    roles: ["client"] },
  { prefix: "/profil",        roles: ["client"] },
  { prefix: "/avis",          roles: ["client"] },
  { prefix: "/suivi",         roles: ["client"] },
  { prefix: "/confirmation",  roles: ["client"] },
];

export async function middleware(req) {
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
    if (!gate.roles.includes(payload.role)) {
      return NextResponse.redirect(new URL("/", req.url));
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
```

### 3. Route Handlers d'auth

#### `app/api/auth/login/route.js`

```js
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
    return NextResponse.json({ message: "Identifiants invalides." }, { status: 401 });
  }
  const token = await signSession(user);
  await setSessionCookie(token);
  return NextResponse.json({
    user: {
      id: user.id, name: user.name, email: user.email, phone: user.phone,
      role: user.role, restaurant_id: user.restaurant_id,
    },
  });
}
```

#### `app/api/auth/register/route.js`

Reproduit la logique de l'ancien `POST /api/auth/register`
([backend/server.js:82-104](../../backend/server.js#L82-L104)) :

```js
import { NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { exec, queryOne } from "@/lib/db";
import { signSession, setSessionCookie } from "@/lib/auth";

const Body = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().nullable().optional(),
  password: z.string().min(1),
});

export async function POST(req) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Nom, email et mot de passe requis." },
      { status: 400 }
    );
  }
  const { name, email, phone, password } = parsed.data;

  const existing = await queryOne("SELECT id FROM users WHERE email = ?", [email]);
  if (existing) {
    return NextResponse.json({ message: "Cet email existe déjà." }, { status: 409 });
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
```

#### `app/api/auth/logout/route.js`

```js
import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ ok: true });
}
```

#### `app/api/auth/me/route.js`

```js
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { findUserById } from "@/lib/queries";

export async function GET() {
  const s = await getSession();
  if (!s) return NextResponse.json({ user: null }, { status: 401 });
  const user = await findUserById(s.id);
  return NextResponse.json({ user });
}
```

### 4. Helpers pour les Route Handlers (consommés par Agent 05)

`lib/auth.js` exporte `getSession()` et `requireRole(...roles)`. Les
Route Handlers (Agent 05) commencent typiquement par :

```js
const session = await requireRole("admin");
if (!session) {
  return NextResponse.json({ message: "Accès refusé." }, { status: 403 });
}
```

### 5. Bug `role === "restaurant"`

L'endpoint `PATCH /api/admin/orders/:id/status`
([backend/server.js:370](../../backend/server.js#L370)) teste
`req.user?.role === "restaurant"` au lieu de `"restaurateur"`. Effet :
le restaurateur passe à travers le check d'ownership et peut modifier
n'importe quelle commande.

**Décision** (locked) : corriger en `"restaurateur"` lors du portage
dans `app/api/admin/orders/[id]/status/route.js` (Agent 05). Documenter
le changement dans le release note du cutover.

## Critères de "Done"

- [ ] `POST /api/auth/login` avec `admin@leplat.dz` / `admin123`
      renvoie 200 et set un cookie `lpb_session` httpOnly.
- [ ] `POST /api/auth/register` crée un client + auto-login via cookie.
- [ ] `POST /api/auth/logout` efface le cookie ; `GET /api/auth/me`
      renvoie ensuite 401.
- [ ] Visiter `/admin` non connecté redirige vers `/connexion?from=/admin`.
- [ ] Visiter `/admin` connecté en `client` redirige vers `/`.
- [ ] Visiter `/admin` connecté en `admin` rend la page (placeholder
      pour l'instant — le contenu réel arrive avec l'Agent 07).
- [ ] Aucune fuite de `password_hash` dans les réponses JSON.

## Dépendances

- Amont : Agent 03 (lecture `users`).
- Aval : Agent 05 (consomme `requireRole`), Agents 06/07 (consomment
  `getSession` côté Server Components).

## Notes

- **Compat front existant** : l'ancien `js/api.js`
  ([js/api.js:14](../../js/api.js#L14)) attache `Authorization:
  Bearer <token>` depuis `localStorage`. Avec le cookie httpOnly, ce
  code disparaît : les `fetch` same-origin envoient le cookie
  automatiquement. L'Agent 06 mettra à jour les pages publiques en
  conséquence.
- **CSRF** : avec `SameSite=Lax`, les requêtes cross-site GET passent
  mais pas les POST de formulaires cross-origin → suffisant pour ce
  périmètre. Si l'API doit être consommée par d'autres origines, il
  faudra repasser en Bearer ou ajouter un anti-CSRF token.
- **Migration douce** : les utilisateurs déjà connectés via l'ancien
  `localStorage["token"]` seront forcés de se reconnecter au cutover
  (le cookie est inexistant pour eux). Acceptable pour ce périmètre.
