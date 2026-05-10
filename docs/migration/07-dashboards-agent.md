# Agent 07 — Dashboards (admin, restaurateur, client)

> **Décisions verrouillées** : JS, JSX en `.jsx`, cookie httpOnly,
> mutations via `fetch /api/...` (pas de Server Actions).

## Rôle

Porter les **trois dashboards** en pages Next.js, avec gating par rôle
déjà assuré par le middleware (Agent 04). L'objectif est la **parité
fonctionnelle** : mêmes vues, mêmes actions, mêmes appels API.

## Inputs

- HTML/JS existants :
  - [`page/dashboard_admin.html`](../../page/dashboard_admin.html) +
    [`js/admin.js`](../../js/admin.js)
  - [`page/dashboard_restaurateur.html`](../../page/dashboard_restaurateur.html) +
    [`js/restaurateur.js`](../../js/restaurateur.js)
  - [`page/dashboard_clients.html`](../../page/dashboard_clients.html) +
    [`page/dashclient.js`](../../page/dashclient.js)
- API : Agent 05 (endpoints `/api/admin/*`, `/api/restaurant/*`,
  `/api/orders/my`, `/api/restaurants`).
- Auth : Agent 04 (`getSession`, `requireRole`).

## Outputs

- `next-app/app/(admin)/admin/page.jsx`
- `next-app/app/(admin)/admin/layout.jsx` (sidebar admin si présente
  dans l'HTML d'origine)
- `next-app/app/(restaurateur)/restaurateur/page.jsx`
- `next-app/app/(restaurateur)/restaurateur/layout.jsx`
- `next-app/app/(client)/dashboard/page.jsx`
- Composants client pour les zones interactives (tableaux, formulaires
  de mise à jour de statut, modal d'ajout d'utilisateur, etc.) — par
  exemple `app/(admin)/admin/_components/AdminUsersTable.jsx`.

## Stratégie commune

1. **Page = Server Component** : récupère les données initiales via
   `query(...)` directement (pas via fetch sur localhost — gain de
   latence, pas besoin de cookie pour s'auto-appeler).
2. **Sous-composants `"use client"`** pour les interactions :
   - boutons "Changer statut commande"
   - formulaires "Créer restaurant" / "Modifier menu"
   - sélecteurs de rôle utilisateur (admin)
3. Les actions mutatives passent par les Route Handlers de l'Agent 05
   via `fetch`. Le cookie httpOnly part automatiquement.

## Dashboard Admin (`/admin`)

### Sections (parité avec `dashboard_admin.html`)

1. **KPIs** : clients, restaurants, commandes, revenus.
   → Server : requêtes SQL directes (4 requêtes courtes).
2. **Liste des utilisateurs** :
   → Server : `query("SELECT id, name, email, phone, role, restaurant_id, created_at FROM users ORDER BY created_at DESC")`.
   → Client : ligne par utilisateur, sélecteur de rôle (PATCH
   `/api/admin/users/{id}/role`), bouton "Créer utilisateur" qui ouvre
   un formulaire (POST `/api/admin/users`).
3. **Liste des restaurants** :
   → Server : `SELECT * FROM restaurants ORDER BY created_at DESC`.
   → Client : édition inline (PATCH `/api/admin/restaurants/{id}`),
   création (POST `/api/admin/restaurants`).
4. **Liste des commandes** :
   → Server : `query` jointe (clients + restaurants + orders).
   → Client : sélecteur de statut → PATCH `/api/admin/orders/{id}/status`.

### Squelette

```jsx
// app/(admin)/admin/page.jsx
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query } from "@/lib/db";
import AdminUsersTable from "./_components/AdminUsersTable";
import AdminRestaurantsTable from "./_components/AdminRestaurantsTable";
import AdminOrdersTable from "./_components/AdminOrdersTable";

export default async function AdminDashboard() {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/connexion?from=/admin");

  const [stats, users, restaurants, orders] = await Promise.all([
    /* SQL équivalente à GET /api/admin/stats */,
    query("SELECT id, name, email, phone, role, restaurant_id, created_at FROM users ORDER BY created_at DESC"),
    query("SELECT * FROM restaurants ORDER BY created_at DESC"),
    query(`
      SELECT o.id, o.client_id, o.restaurant_id, o.total_amount, o.status, o.created_at,
             u.name AS client_name, r.name AS restaurant_name
      FROM orders o
      JOIN users u ON u.id = o.client_id
      JOIN restaurants r ON r.id = o.restaurant_id
      ORDER BY o.created_at DESC
    `),
  ]);

  return (
    <div className="...classes Tailwind héritées du HTML admin...">
      {/* KPIs */}
      {/* Tabs ou sections */}
      <AdminUsersTable initial={users} />
      <AdminRestaurantsTable initial={restaurants} />
      <AdminOrdersTable initial={orders} />
    </div>
  );
}
```

> Le middleware redirige déjà les non-admins, mais on garde le
> `redirect()` ici comme défense en profondeur.

### Exemple de sous-composant client

```jsx
// app/(admin)/admin/_components/AdminOrdersTable.jsx
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";

const STATUSES = ["pending", "confirmed", "preparing", "on_the_way", "delivered", "cancelled"];

export default function AdminOrdersTable({ initial }) {
  const [rows, setRows] = useState(initial);
  const router = useRouter();

  async function changeStatus(id, status) {
    const res = await fetch(`/api/admin/orders/${id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setRows((prev) => prev.map((r) => r.id === id ? { ...r, status } : r));
      router.refresh();
    }
  }

  return (
    <table>
      {/* en-tête */}
      <tbody>
        {rows.map((o) => (
          <tr key={o.id}>
            <td>{o.id}</td>
            <td>{o.client_name}</td>
            <td>{o.restaurant_name}</td>
            <td>{o.total_amount}</td>
            <td><OrderStatusBadge status={o.status} /></td>
            <td>
              <select value={o.status} onChange={(e) => changeStatus(o.id, e.target.value)}>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

## Dashboard Restaurateur (`/restaurateur`)

### Sections

1. **Infos restaurant** :
   → `query("SELECT * FROM restaurants WHERE id = ?", [session.restaurantId])`.
2. **Menu** :
   → Liste : `listMenuItemsByRestaurant(session.restaurantId)`.
   → Création : POST `/api/restaurant/menu-items` (formulaire client).
   → Édition / disponibilité : PATCH `/api/restaurant/menu-items/{id}`.
3. **Commandes reçues** :
   → `query("SELECT ... FROM orders ... WHERE restaurant_id = ?", ...)`.
   → Mise à jour de statut : PATCH `/api/admin/orders/{id}/status`
     **(URL partagée avec l'admin)**.

### Particularités

- Le composant `RestaurantOrdersTable` doit gérer la transition de
  statut commande (`pending → confirmed → preparing → on_the_way →
  delivered` ou `cancelled`).
- **Sécurité** : tester explicitement qu'un restaurateur ne peut pas
  modifier la commande d'un **autre** restaurant (l'API doit renvoyer
  403). C'est précisément le bug `role === "restaurant"` corrigé en
  Agent 04 §5.

## Dashboard Client (`/dashboard`)

### Sections (parité avec `dashboard_clients.html`)

1. **Salutation** + **Catégories** + **Restaurants suggérés**.
   → Server : `query` filtré par catégorie/random/top.
2. **Mes commandes en cours / récentes**.
   → Server : `query` équivalent à `GET /api/orders/my`.
3. **Cartes restaurants** (filtrables) :
   → Composant client si filtres dynamiques, sinon liens vers
   `/recherche?category=...`.

> Plus simple que les deux autres dashboards — surtout présentationnel.

## Conventions visuelles

- Reprendre **les classes Tailwind exactes** du HTML d'origine pour
  chaque section (sidebar, cards, tableaux, badges de statut).
- Les couleurs de statut (badge `pending` orange, `delivered` vert,
  etc.) suivent les tokens du `tailwind.config.js` (Agent 02).
- Les icônes Material Symbols restent identiques (`<span
  className="material-symbols-outlined">restaurant</span>`).

## Composant partagé : `OrderStatusBadge`

`components/ui/OrderStatusBadge.jsx` :

```jsx
const CLASSES = {
  pending:    "bg-orange-100 text-orange-700",
  confirmed:  "bg-blue-100 text-blue-700",
  preparing:  "bg-yellow-100 text-yellow-700",
  on_the_way: "bg-purple-100 text-purple-700",
  delivered:  "bg-green-100 text-green-700",
  cancelled:  "bg-red-100 text-red-700",
};

const LABELS = {
  pending: "En attente",
  confirmed: "Confirmée",
  preparing: "En préparation",
  on_the_way: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

export function OrderStatusBadge({ status }) {
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${CLASSES[status] || ""}`}>
      {LABELS[status] || status}
    </span>
  );
}
```

Utilisé par les trois dashboards.

## Critères de "Done"

- [ ] `/admin` charge les KPIs, listes utilisateurs/restaurants/commandes
      avec un compte admin.
- [ ] `/restaurateur` charge le profil restaurant, le menu, les
      commandes reçues avec un compte restaurateur (test : créer un
      restaurateur via `/admin` au préalable).
- [ ] `/dashboard` charge correctement avec un compte client.
- [ ] Toutes les actions mutatives (changement de statut, ajout
      restaurant, ajout user, etc.) fonctionnent et reflètent
      immédiatement dans l'UI (via `router.refresh()` ou état local).
- [ ] Tentative d'accès cross-rôle (client → /admin) redirige
      proprement.

## Dépendances

- Amont : Agents 02, 03, 04, 05.
- Aval : Agent 08.

## Notes

- L'usage de **Server Actions** est une alternative idiomatique pour
  les forms (ex. ajout d'un menu_item). On reste sur les Route Handlers
  pour avoir une **seule source de vérité** côté API et conserver la
  parité avec l'ancien backend Express.
- Pour les listes longues (centaines de commandes), prévoir une
  pagination simple (`?page=N&size=50`). Dans la base actuelle, la
  volumétrie est faible — la pagination est **optionnelle** dans cette
  migration.
