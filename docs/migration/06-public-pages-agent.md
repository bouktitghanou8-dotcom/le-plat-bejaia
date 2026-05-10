# Agent 06 — Pages publiques & client

> **Décisions verrouillées** : JS, JSX en `.jsx`, cookie httpOnly
> (les `fetch` same-origin envoient le cookie automatiquement —
> plus de `Authorization: Bearer ...`).

## Rôle

Porter en JSX/React **toutes les pages destinées au visiteur et au
client**, en préservant strictement le visuel et le comportement. Cet
agent ne traite **pas** les dashboards (Agent 07).

## Inputs

- HTML existants à transposer :
  - [`index.html`](../../index.html) — landing
  - [`page/recherche.html`](../../page/recherche.html) — catalogue / recherche
  - [`page/detail_restaurant.html`](../../page/detail_restaurant.html) — fiche restaurant
  - [`page/connexion.html`](../../page/connexion.html) — login
  - [`page/inscription.html`](../../page/inscription.html) — register
  - [`page/panier.html`](../../page/panier.html) — panier
  - [`page/paiment_cart.html`](../../page/paiment_cart.html) — paiement
  - [`page/confirme_commande.html`](../../page/confirme_commande.html) — confirmation
  - [`page/suiver_commande.html`](../../page/suiver_commande.html) — suivi
  - [`page/historique_commande.html`](../../page/historique_commande.html) — historique
  - [`page/profile_clients.html`](../../page/profile_clients.html) — profil
  - [`page/avis.html`](../../page/avis.html) — avis
- JS existants à porter :
  - [`js/conn.js`](../../js/conn.js), [`js/inscription.js`](../../js/inscription.js)
  - [`js/rech.js`](../../js/rech.js), [`js/detail_restaurant.js`](../../js/detail_restaurant.js)
  - [`js/profile_clients.js`](../../js/profile_clients.js)
  - [`page/panier.js`](../../page/panier.js), [`page/confirme_command.js`](../../page/confirme_command.js)
  - [`js/acc.js`](../../js/acc.js) — **à supprimer** au profit d'une navigation propre via `<Link>`.
- Layout, Header, Footer fournis par l'Agent 02.
- Endpoints API fournis par l'Agent 05.
- Helpers de session par l'Agent 04.

## Outputs

| Source HTML | Route Next.js | Fichier |
|---|---|---|
| `index.html` | `/` | `app/page.jsx` |
| `page/recherche.html` | `/recherche` | `app/(public)/recherche/page.jsx` |
| `page/detail_restaurant.html` | `/restaurants/[id]` | `app/(public)/restaurants/[id]/page.jsx` |
| `page/connexion.html` | `/connexion` | `app/(auth)/connexion/page.jsx` |
| `page/inscription.html` | `/inscription` | `app/(auth)/inscription/page.jsx` |
| `page/panier.html` | `/panier` | `app/(client)/panier/page.jsx` |
| `page/paiment_cart.html` | `/paiement` | `app/(client)/paiement/page.jsx` |
| `page/confirme_commande.html` | `/confirmation/[id]` | `app/(client)/confirmation/[id]/page.jsx` |
| `page/suiver_commande.html` | `/suivi/[id]` | `app/(client)/suivi/[id]/page.jsx` |
| `page/historique_commande.html` | `/historique` | `app/(client)/historique/page.jsx` |
| `page/profile_clients.html` | `/profil` | `app/(client)/profil/page.jsx` |
| `page/avis.html` | `/avis/[restaurantId]` | `app/(client)/avis/[restaurantId]/page.jsx` |

> Les segments `(public)`, `(auth)`, `(client)` sont des **route groups**
> Next.js (parenthèses) qui n'apparaissent pas dans l'URL mais
> permettent de monter des layouts spécifiques. `(client)/layout.jsx`
> contiendra le `CartProvider`.

## Méthode de conversion HTML → JSX

Pour chaque fichier `page/X.html` :

1. **Copier le `<body>`** (sans le `<header>` ni `<footer>` qui sont
   désormais dans le layout racine).
2. **Transformer la syntaxe** :
   - `class=` → `className=`
   - `for=` → `htmlFor=`
   - `<input ...>` → `<input ... />` (auto-fermeture)
   - Supprimer `<script src="../js/api.js">`, `<script src="../js/acc.js">`,
     etc. — les comportements sont reportés dans le composant React.
   - Supprimer le `<script id="tailwind-config">` et la `<script
     src="https://cdn.tailwindcss.com">` (le Tailwind est maintenant
     unifié — Agent 02).
3. **Conserver les classes Tailwind à l'identique** pour préserver
   le visuel.
4. **Remplacer les `<a href="autre.html">`** par `<Link href="/route">`
   selon la table de mapping ci-dessus.
5. **Remplacer les `onclick`/listeners du JS associé** par des
   handlers React (`onClick`, `onSubmit`).
6. **Marquer `"use client"`** uniquement les pages qui ont besoin
   d'interactivité (formulaires, panier, listes filtrables). Les pages
   purement présentationnelles peuvent rester Server Components.

## Détails par page

### `/` (landing — `app/page.jsx`)

Server Component (par défaut).

- Sections : Hero, "Comment ça marche", Restaurants vedettes, App
  promo, Newsletter.
- Pour la section "Restaurants vedettes" : `await query(...)` côté
  serveur directement (pas via `/api/restaurants` — économise un
  round-trip).
- Aucun JS interactif requis hormis ce que `Header`/`Footer` gèrent.

### `/recherche` (catalogue — Server + Client)

- Server Component qui lit `searchParams` (`q`, `category`) et appelle
  `query(...)` directement.
- Affiche les cartes restaurant. Boutons "Commander" → `<Link href="/restaurants/{id}">`.
- Le filtre par catégorie peut être un `<form>` qui pousse les query
  params (toujours côté serveur, pas de JS).

### `/restaurants/[id]` (fiche — Server + Client)

- Server Component charge restaurant + menu via `query(...)`.
- Composant client `MenuList` :
  - Rend les sections par catégorie (`Entrées`, `Plats principaux`,
    `Desserts`, `Boissons`).
  - Bouton "Ajouter" sur chaque article → ajoute au panier
    (CartProvider, voir ci-dessous) puis affiche un toast.
  - Boutons d'ancres (`Entrées`/`Plats principaux`/...) : simples
    `<a href="#menu-plats">` ou `scrollIntoView` via `useRef`.
- Bouton "Laisser un avis" → `<Link href="/avis/{id}">`.

### `/connexion` (login — Client Component)

```jsx
"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function ConnexionPage() {
  const router = useRouter();
  const search = useSearchParams();
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: String(fd.get("email") || ""),
        password: String(fd.get("password") || ""),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.message || "Connexion impossible.");
      setPending(false);
      return;
    }
    const from = search.get("from");
    const role = data.user?.role;
    const target =
      from ||
      (role === "admin" ? "/admin"
      : role === "restaurateur" ? "/restaurateur"
      : "/dashboard");
    router.push(target);
    router.refresh();
  }

  // …rendre le HTML de page/connexion.html en JSX, avec onSubmit + champ d'erreur
}
```

### `/inscription` (Client Component)

Mêmes patterns que `/connexion`, en POST sur `/api/auth/register`.
Redirection finale vers `/dashboard` (rôle créé = `client`).

### `/panier` (Client Component)

- Lit le panier depuis le `CartProvider`.
- Permet de modifier les quantités (boutons +/-) et de supprimer.
- Bouton "Passer la commande" → `<Link href="/paiement">`.
- Persistance : `localStorage["cartItems"]` (parité avec l'existant —
  l'Agent ne change pas le format).

### `/paiement` (Client Component)

- Récupère le panier (CartProvider).
- Champ `deliveryAddress`, choix `paymentMethod` (cash/card).
- Au submit : `fetch("/api/orders", { method: "POST", ... })` → si OK,
  vide le panier et redirige vers `/confirmation/{orderId}`.

### `/confirmation/[id]` (Server Component)

- Affiche un message de succès et un récap minimal (comme dans
  `confirme_commande.html`). `await queryOne("SELECT ... FROM orders
  WHERE id = ? AND client_id = ?", [id, session.id])`.

### `/suivi/[id]` (Server Component)

- Affiche le statut de la commande.
- Pour la parité stricte (l'app actuelle n'avait pas de polling), pas
  de polling automatique. Optionnel : bouton "Rafraîchir" qui appelle
  `router.refresh()`.

### `/historique` (Server Component)

- `await query(...)` pour les commandes du client connecté
  (`getSession`).
- Bouton "Annuler la commande" : reproduit le faux feedback de
  l'`acc.js` actuel (changement visuel sans appel API), pour parité
  stricte. À documenter comme dette.

### `/profil` (Server + Client)

- Server : récupère `findUserById(session.id)`.
- Client : formulaire de modif (champs `name`, `phone`).
  L'API actuelle n'expose **pas** d'endpoint d'update de profil →
  conserver le formulaire **non fonctionnel** (parité stricte) ou
  désactiver le bouton "Enregistrer". Ne **pas** ajouter d'endpoint
  `PATCH /api/users/me` dans cette migration.

### `/avis/[restaurantId]` (Client Component)

- Formulaire de notation. L'API `reviews` n'existe pas → le formulaire
  reste **non fonctionnel** (cf. Q10 de l'Overview). Conserver le
  visuel et afficher un toast "Bientôt disponible" au submit, ou
  désactiver le bouton.

## Composant partagé `CartProvider`

`components/cart/CartProvider.jsx` (Client Component) :

```jsx
"use client";
import { createContext, useContext, useEffect, useState } from "react";

const Ctx = createContext(null);
const KEY = "cartItems";

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(raw)) setItems(raw);
    } catch {}
  }, []);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  function add(item) {
    setItems((prev) => {
      const i = prev.findIndex((x) => x.name === item.name);
      if (i >= 0) {
        const next = [...prev];
        next[i] = { ...next[i], qty: next[i].qty + (item.qty ?? 1), price: item.price ?? next[i].price };
        return next;
      }
      return [...prev, { name: item.name, price: Number(item.price) || 0, qty: Number(item.qty) || 1, menuItemId: item.menuItemId }];
    });
  }

  function remove(name) {
    setItems((prev) => prev.filter((x) => x.name !== name));
  }

  function setQty(name, qty) {
    setItems((prev) => prev.map((x) => x.name === name ? { ...x, qty: Math.max(1, qty) } : x));
  }

  function clear() {
    setItems([]);
  }

  const total = items.reduce((s, x) => s + x.price * x.qty, 0);

  return (
    <Ctx.Provider value={{ items, add, remove, setQty, clear, total }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("CartProvider manquant");
  return c;
}
```

> **Format préservé** : `{ name, price, qty }` exactement comme
> `acc.js` l'écrivait — un utilisateur qui aurait des items en
> `localStorage` au moment du déploiement les retrouve. Ajouter
> `menuItemId` est rétrocompatible.

Monter `<CartProvider>` dans `app/(client)/layout.jsx` :

```jsx
import { CartProvider } from "@/components/cart/CartProvider";

export default function ClientLayout({ children }) {
  return <CartProvider>{children}</CartProvider>;
}
```

## Suppression de `js/acc.js`

`js/acc.js` était un délégateur global qui devinait l'intention par le
**texte** des boutons. C'est précisément ce qu'on remplace :

- "Connexion"/"Inscription" → `<Link>` dans `Header.jsx` (Agent 02).
- "Commander" → `<Link href="/restaurants/{id}">` dans la carte
  restaurant.
- "Ajouter" → `onClick` qui appelle `useCart().add(...)`.
- "Voir tout" → `<Link href="/recherche">`.
- "Laisser un avis" → `<Link href="/avis/{id}">`.
- "Annuler la commande" → handler `onClick` local sur `/historique`.
- Logo "Le Plat Béjaïa" → `<Link href="/">` dans le `BrandLink`.

Aucune dépendance JS globale ne subsiste après cet agent.

## Critères de "Done"

- [ ] Les 12 pages publiques/client sont rendues à leurs nouvelles
      URLs et chargent sans erreur console.
- [ ] Comparaison visuelle côte à côte avec l'ancienne version :
      pixel-équivalent (ou très proche, à >99 % de fidélité).
- [ ] Login/Logout cycle complet fonctionne (avec cookie httpOnly).
- [ ] Ajout au panier persiste après reload.
- [ ] Création de commande aboutit et l'`Order` est visible dans
      `/historique`.
- [ ] Aucune référence à `acc.js`, `api.js`, ni à `cdn.tailwindcss.com`
      dans le DOM rendu.

## Dépendances

- Amont : Agents 02 (layout/design), 04 (auth), 05 (API).
- Aval : Agent 08 (QA).

## Notes

- **Pages 100% client à éviter** : `app/page.jsx` (landing) doit rester
  Server Component pour le SEO et la perf. Si une section a besoin de
  JS, l'isoler dans un sous-composant `"use client"`.
- Si Q7 = oui (préserver les anciennes URLs `.html`), ajouter dans
  `next.config.js` :
  ```js
  async redirects() {
    return [
      { source: "/page/connexion.html", destination: "/connexion", permanent: true },
      // ... une ligne par ancienne URL
    ];
  }
  ```
