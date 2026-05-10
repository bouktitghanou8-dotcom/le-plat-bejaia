# Agent 05 — API Routes

> **Décisions verrouillées** : JS, Route Handlers Next.js (pas de
> Server Actions pour la couche REST), validation `zod`.

## Rôle

Porter les **25 endpoints** Express existants en Route Handlers
Next.js, **avec parité fonctionnelle stricte** : mêmes URLs, mêmes
verbes, mêmes payloads d'entrée et de sortie, mêmes codes HTTP, mêmes
messages d'erreur **en français**.

## Inputs

- Code source de référence : [`backend/server.js`](../../backend/server.js)
  (lignes 73 à 393).
- Helpers : `lib/db.js`, `lib/queries.js` (Agent 03), `lib/auth.js`
  (Agent 04).
- Validation : `zod` (installé Agent 01).

## Outputs

Une route handler par endpoint, dans `next-app/app/api/`.

### Table de mapping (tous les endpoints)

| # | Méthode | URL | Auth | Rôle | Fichier cible | Source Express |
|---|---------|-----|------|------|---------------|----------------|
| 1 | GET | `/api/health` | — | — | `app/api/health/route.js` | L73-80 (livré par Agent 03) |
| 2 | POST | `/api/auth/register` | — | — | `app/api/auth/register/route.js` | L82-104 (livré par Agent 04) |
| 3 | POST | `/api/auth/login` | — | — | `app/api/auth/login/route.js` | L106-128 (livré par Agent 04) |
| 4 | POST | `/api/auth/logout` | ✓ | tous | `app/api/auth/logout/route.js` | (nouveau, Agent 04) |
| 5 | GET | `/api/auth/me` | ✓ | tous | `app/api/auth/me/route.js` | (nouveau, Agent 04) |
| 6 | GET | `/api/restaurants` | — | — | `app/api/restaurants/route.js` | L130-156 |
| 7 | GET | `/api/restaurants/:id/menu` | — | — | `app/api/restaurants/[id]/menu/route.js` | L158-165 |
| 8 | POST | `/api/orders` | ✓ | client | `app/api/orders/route.js` | L167-207 |
| 9 | GET | `/api/orders/my` | ✓ | client | `app/api/orders/my/route.js` | L209-219 |
| 10 | GET | `/api/admin/stats` | ✓ | admin | `app/api/admin/stats/route.js` | L221-232 |
| 11 | GET | `/api/admin/users` | ✓ | admin | `app/api/admin/users/route.js` (`GET`) | L234-239 |
| 12 | POST | `/api/admin/users` | ✓ | admin | `app/api/admin/users/route.js` (`POST`) | L280-301 |
| 13 | PATCH | `/api/admin/users/:id/role` | ✓ | admin | `app/api/admin/users/[id]/role/route.js` | L241-249 |
| 14 | GET | `/api/admin/restaurants` | ✓ | admin | `app/api/admin/restaurants/route.js` (`GET`) | L251-254 |
| 15 | POST | `/api/admin/restaurants` | ✓ | admin | `app/api/admin/restaurants/route.js` (`POST`) | L256-264 |
| 16 | PATCH | `/api/admin/restaurants/:id` | ✓ | admin | `app/api/admin/restaurants/[id]/route.js` | L266-274 |
| 17 | POST | `/api/admin/menu-items` | ✓ | admin | `app/api/admin/menu-items/route.js` | L276-278 (renvoie 403 figé) |
| 18 | GET | `/api/admin/orders` | ✓ | admin | `app/api/admin/orders/route.js` | L381-393 |
| 19 | PATCH | `/api/admin/orders/:id/status` | ✓ | admin OU restaurateur | `app/api/admin/orders/[id]/status/route.js` | L364-379 |
| 20 | GET | `/api/restaurant/me` | ✓ | restaurateur | `app/api/restaurant/me/route.js` | L303-309 |
| 21 | GET | `/api/restaurant/menu-items` | ✓ | restaurateur | `app/api/restaurant/menu-items/route.js` (`GET`) | L311-318 |
| 22 | POST | `/api/restaurant/menu-items` | ✓ | restaurateur | `app/api/restaurant/menu-items/route.js` (`POST`) | L320-331 |
| 23 | PATCH | `/api/restaurant/menu-items/:id` | ✓ | restaurateur | `app/api/restaurant/menu-items/[id]/route.js` | L333-348 |
| 24 | GET | `/api/restaurant/orders` | ✓ | restaurateur | `app/api/restaurant/orders/route.js` | L350-362 |

> Quand un fichier `route.js` regroupe plusieurs verbes
> (GET + POST sur la même URL), exporter `GET`, `POST`, etc., dans le
> **même** fichier.

## Patterns à suivre

### Pattern 1 — Route publique simple

```js
// app/api/restaurants/route.js
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export async function GET(req) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim();
  const category = (searchParams.get("category") || "").trim();

  const params = [];
  const filters = ["r.is_active = 1"];
  if (q) {
    filters.push("(r.name LIKE ? OR r.description LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  if (category) {
    filters.push("r.category = ?");
    params.push(category);
  }

  const sql = `
    SELECT r.*, COALESCE(AVG(rv.rating), 0) AS avg_rating, COUNT(rv.id) AS reviews_count
    FROM restaurants r
    LEFT JOIN reviews rv ON rv.restaurant_id = r.id
    WHERE ${filters.join(" AND ")}
    GROUP BY r.id
    ORDER BY avg_rating DESC, r.created_at DESC
  `;
  const rows = await query(sql, params);
  return NextResponse.json(rows);
}
```

### Pattern 2 — Route avec validation et rôle

```js
// app/api/admin/users/[id]/role/route.js
import { NextResponse } from "next/server";
import { z } from "zod";
import { exec } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const Body = z.object({
  // Note : l'Express d'origine accepte "restaurant" (avec r.0). Pour parité stricte,
  // garder ces 3 valeurs ; pour cohérence avec le reste de l'app, remplacer
  // par "restaurateur". Décision finale : voir release-note Agent 04 §5.
  role: z.enum(["admin", "restaurateur", "client"]),
  restaurantId: z.number().int().positive().nullable().optional(),
});

export async function PATCH(req, ctx) {
  const session = await requireRole("admin");
  if (!session) {
    return NextResponse.json({ message: "Accès refusé." }, { status: 403 });
  }

  const { id } = await ctx.params;
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: "Rôle invalide." }, { status: 400 });
  }

  await exec(
    "UPDATE users SET role = ?, restaurant_id = ? WHERE id = ?",
    [parsed.data.role, parsed.data.restaurantId ?? null, Number(id)]
  );
  return NextResponse.json({ message: "Rôle mis à jour." });
}
```

### Pattern 3 — Transaction (création de commande)

```js
// app/api/orders/route.js
import { NextResponse } from "next/server";
import { z } from "zod";
import { withTransaction } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const Body = z.object({
  restaurantId: z.number().int().positive(),
  items: z.array(z.object({
    menuItemId: z.number().int().positive(),
    quantity: z.number().int().positive().default(1),
  })).min(1),
  deliveryAddress: z.string().nullable().optional(),
  paymentMethod: z.enum(["cash", "card"]).default("cash"),
});

export async function POST(req) {
  const session = await requireRole("client");
  if (!session) {
    return NextResponse.json({ message: "Accès refusé." }, { status: 403 });
  }

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: "Commande invalide." }, { status: 400 });
  }

  try {
    const orderId = await withTransaction(async (conn) => {
      let total = 0;
      for (const it of parsed.data.items) {
        const [rows] = await conn.query(
          "SELECT id, price FROM menu_items WHERE id = ?",
          [it.menuItemId]
        );
        const r = rows[0];
        if (!r) throw new Error("Article introuvable.");
        total += Number(r.price) * it.quantity;
      }

      const [orderResult] = await conn.query(
        "INSERT INTO orders (client_id, restaurant_id, total_amount, status, delivery_address, payment_method) VALUES (?, ?, ?, 'pending', ?, ?)",
        [
          session.id, parsed.data.restaurantId, total,
          parsed.data.deliveryAddress ?? null,
          parsed.data.paymentMethod,
        ]
      );
      const newId = orderResult.insertId;

      for (const it of parsed.data.items) {
        const [rows] = await conn.query(
          "SELECT price FROM menu_items WHERE id = ?",
          [it.menuItemId]
        );
        const unitPrice = Number(rows[0].price);
        await conn.query(
          "INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price) VALUES (?, ?, ?, ?)",
          [newId, it.menuItemId, it.quantity, unitPrice]
        );
      }

      return newId;
    });
    return NextResponse.json({ message: "Commande créée.", orderId }, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { message: e.message || "Erreur de création de commande." },
      { status: 400 }
    );
  }
}
```

> **Sécurité préservée** : le prix unitaire est **relu** depuis la base
> dans la transaction, comme dans le code Express. Ne **jamais** faire
> confiance au prix envoyé par le client.

### Pattern 4 — Route restaurateur avec ownership

```js
// app/api/restaurant/menu-items/[id]/route.js (PATCH)
import { NextResponse } from "next/server";
import { z } from "zod";
import { exec, queryOne } from "@/lib/db";
import { requireRole } from "@/lib/auth";

const Body = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  price: z.number().nonnegative(),
  category: z.string().default("Plat"),
  image_url: z.string().nullable().optional(),
  is_available: z.boolean(),
});

export async function PATCH(req, ctx) {
  const session = await requireRole("restaurateur");
  if (!session) {
    return NextResponse.json({ message: "Accès refusé." }, { status: 403 });
  }
  if (!session.restaurantId) {
    return NextResponse.json(
      { message: "Aucun restaurant lié à ce compte." },
      { status: 400 }
    );
  }

  const { id } = await ctx.params;
  const item = await queryOne(
    "SELECT restaurant_id FROM menu_items WHERE id = ?", [id]
  );
  if (!item || Number(item.restaurant_id) !== session.restaurantId) {
    return NextResponse.json(
      { message: "Modification non autorisée." },
      { status: 403 }
    );
  }

  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ message: "Données invalides." }, { status: 400 });
  }
  const b = parsed.data;
  await exec(
    "UPDATE menu_items SET name = ?, description = ?, price = ?, category = ?, image_url = ?, is_available = ? WHERE id = ?",
    [b.name, b.description ?? null, Number(b.price), b.category ?? "Plat", b.image_url ?? null, b.is_available ? 1 : 0, Number(id)]
  );
  return NextResponse.json({ message: "Article menu mis à jour." });
}
```

## Conventions

- **Codes HTTP** : reprendre exactement ceux de l'Express d'origine
  (200, 201, 400, 401, 403, 404, 409, 500).
- **Messages** : copier-coller depuis l'original (en français,
  inchangés).
- **Format JSON** : ne **pas** wrapper dans `{ data: ... }` ; rendre la
  même forme que l'API existante (la plupart des endpoints renvoient
  des tableaux ou objets bruts).
- **Logging** : pour les 500, `console.error(err)` avant de répondre,
  comme l'Express handler global ([backend/server.js:395-398](../../backend/server.js#L395-L398)).
- **Champs DB** : `restaurant_id`, `delivery_fee`, etc. en
  `snake_case` côté JSON (parité). Les noms camelCase (`restaurantId`,
  `deliveryAddress`) ne s'appliquent qu'à l'**input** des POST/PATCH,
  comme dans l'Express actuel.

## Sous-découpage suggéré (si parallélisation)

Cet agent peut être découpé en **5 sous-agents** parallèles :

- 05a — `auth/*` (déjà couvert par Agent 04)
- 05b — `restaurants/*` + `restaurants/[id]/menu` (publics)
- 05c — `orders/*` (transaction)
- 05d — `admin/*` (stats, users, restaurants, orders)
- 05e — `restaurant/*` (vue restaurateur)

Chaque sous-agent travaille sur son sous-arbre et n'a aucune
collision de fichiers.

## Critères de "Done"

- [ ] Tous les 24 endpoints du tableau sont implémentés.
- [ ] Pour chaque endpoint, un test manuel par `curl` confirme la
      parité avec l'ancien Express (status, body, headers `Set-Cookie`
      le cas échéant).
- [ ] Aucune route ne renvoie un `password_hash`.
- [ ] Les bodies invalides renvoient `400` avec le message original.
- [ ] Les accès non autorisés renvoient `401` (pas de session) ou `403`
      (mauvais rôle).
- [ ] La création de commande est transactionnelle et rollback en cas
      d'erreur (vérifier en injectant un `menuItemId` invalide).

## Dépendances

- Amont : Agents 03 (DB), 04 (auth helpers).
- Aval : Agents 06, 07 (les pages consomment ces endpoints).

## Tests de parité — collection PowerShell minimale

```powershell
$base = "http://localhost:3000/api"
$session = $null

Invoke-RestMethod -Uri "$base/auth/login" -Method POST `
  -ContentType "application/json" `
  -Body '{"email":"admin@leplat.dz","password":"admin123"}' `
  -SessionVariable session

Invoke-RestMethod -Uri "$base/admin/stats" -WebSession $session
Invoke-RestMethod -Uri "$base/restaurants"
Invoke-RestMethod -Uri "$base/restaurants/1/menu"
```

À répliquer pour les 24 endpoints (l'Agent 08 produit la liste
complète).
