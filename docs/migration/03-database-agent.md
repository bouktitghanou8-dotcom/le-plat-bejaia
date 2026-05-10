# Agent 03 — Base de données (MySQL)

> **Décisions verrouillées** : JS, SQL brut via `mysql2/promise`, schéma MySQL inchangé.

## Rôle

Mettre en place la couche d'accès à MySQL pour Next.js, **sans toucher
au schéma**. Fournir un pool de connexions singleton (compatible hot
reload `next dev`), des helpers de requête, et une route `health` pour
valider la connectivité.

## Inputs

- Schéma existant : [`backend/sql/schema.sql`](../../backend/sql/schema.sql)
  (inchangé).
- Variables d'env définies par l'Agent 01 (`DB_HOST`, `DB_PORT`,
  `DB_USER`, `DB_PASSWORD`, `DB_NAME`).

## Outputs

- `next-app/lib/db.js` : pool singleton `mysql2/promise` + helpers
  (`query`, `queryOne`, `exec`, `withTransaction`).
- `next-app/lib/queries.js` : helpers pour les requêtes fréquentes
  (`findUserByEmail`, `findUserById`, …).
- `next-app/app/api/health/route.js` : équivalent de l'ancien
  `GET /api/health`.

## Étapes

### 1. `lib/db.js` — pool singleton compatible HMR

```js
import "server-only";
import mysql from "mysql2/promise";

const pool =
  globalThis.__mysqlPool ??
  mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "multi_restaurant",
    waitForConnections: true,
    connectionLimit: 10,
    namedPlaceholders: false,
    dateStrings: false,
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__mysqlPool = pool;
}

export { pool };

export async function query(sql, params = []) {
  const [rows] = await pool.query(sql, params);
  return rows;
}

export async function queryOne(sql, params = []) {
  const rows = await query(sql, params);
  return rows[0] ?? null;
}

export async function exec(sql, params = []) {
  const [result] = await pool.query(sql, params);
  return {
    insertId: result.insertId ?? 0,
    affectedRows: result.affectedRows ?? 0,
  };
}

export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
```

> Le `import "server-only"` empêche l'inclusion accidentelle dans un
> Client Component.
>
> Le pattern `globalThis.__mysqlPool` empêche la création d'un nouveau
> pool à chaque hot reload en `next dev` (sinon : accumulation de
> connexions et erreur "Too many connections").

### 2. `lib/queries.js`

Centraliser les requêtes répétées. **Ne pas** sur-abstraire : ce
fichier doit rester un simple recueil de fonctions.

```js
import { queryOne, query } from "@/lib/db";

export function findUserByEmail(email) {
  return queryOne("SELECT * FROM users WHERE email = ?", [email]);
}

export function findUserById(id) {
  return queryOne(
    "SELECT id, name, email, phone, role, restaurant_id, created_at FROM users WHERE id = ?",
    [id]
  );
}

export function findRestaurantById(id) {
  return queryOne("SELECT * FROM restaurants WHERE id = ?", [id]);
}

export function listMenuItemsByRestaurant(restaurantId) {
  return query(
    "SELECT id, restaurant_id, name, description, price, category, image_url, is_available FROM menu_items WHERE restaurant_id = ? ORDER BY id DESC",
    [restaurantId]
  );
}
```

### 3. `app/api/health/route.js`

```js
import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

export async function GET() {
  try {
    await pool.query("SELECT 1");
    return NextResponse.json({ ok: true, message: "API + MySQL OK" });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message: "MySQL indisponible",
        error: String(error.message),
      },
      { status: 500 }
    );
  }
}
```

### 4. Convention sur les types renvoyés

- Les `DECIMAL(10,2)` reviennent comme **string** par défaut depuis
  `mysql2`. Conserver ce comportement (parité avec l'ancien backend qui
  faisait `Number(...)` à la lecture).
- Les `TIMESTAMP` reviennent comme `Date`. À sérialiser en ISO via
  `JSON.stringify` automatiquement.
- Les booléens DB (`TINYINT(1)`) reviennent comme `0` ou `1` —
  préserver pour parité.

### 5. Validation manuelle

```powershell
# S'assurer que MySQL tourne et que la base multi_restaurant existe
cd next-app
npm run dev
# Dans un autre terminal
curl http://localhost:3000/api/health
# → {"ok":true,"message":"API + MySQL OK"}
```

## Critères de "Done"

- [ ] `lib/db.js` exporte un `pool` unique par process (vérifier via
      hot reload : pas de fuite).
- [ ] `lib/queries.js` expose au minimum `findUserByEmail`,
      `findUserById`, `findRestaurantById`, `listMenuItemsByRestaurant`.
- [ ] `GET /api/health` renvoie `{ ok: true }` quand MySQL tourne, et
      `{ ok: false, ... }` (status 500) quand MySQL est arrêté.
- [ ] Aucun fichier `lib/*` n'est importé par un Client Component (un
      `import "server-only"` empêche les régressions futures).

## Dépendances

- Amont : Agent 01 (scaffolding et `.env.local`).
- Aval : Agents 04 (auth lit `users`) et 05 (toutes les routes API).

## Notes

- **Schéma figé** : ne **pas** ajouter de table, colonne ou index dans
  cette migration. Si une route révèle un besoin (par ex. index sur
  `orders.client_id`), le documenter pour une story d'optimisation
  ultérieure.
- **Seed** : `backend/sql/schema.sql` reste la source. Il est
  destructif (`DROP DATABASE`) : ne **jamais** l'exécuter en prod, et
  l'utiliser uniquement pour réinitialiser un environnement de dev.
- **Charset** : la base est `utf8mb4_unicode_ci` ; le pool n'a pas
  besoin de `charset` explicite mais peut être ajouté si on observe des
  caractères accentués corrompus :
  `charset: "utf8mb4_unicode_ci"`.
