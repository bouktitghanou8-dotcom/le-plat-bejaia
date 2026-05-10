# Agent 02 — Design System

> **Décisions verrouillées** : JS, App Router, JSX en `.jsx`.

## Rôle

Unifier les **trois sources** actuelles de design tokens
([`DESIGN.md`](../../DESIGN.md), [`tailwind.config.js`](../../tailwind.config.js),
inline `<script id="tailwind-config">` dans chaque `page/*.html`) en
**une seule** configuration Tailwind dans `next-app/`. Câbler les
fonts, les icônes Material Symbols, et fournir les composants de
layout partagés (Header, Footer) pour que les autres agents les
consomment.

But : **aucun changement visuel perceptible** par rapport à la version
HTML statique.

## Inputs

- [`DESIGN.md`](../../DESIGN.md) : source de vérité des tokens.
- [`tailwind.config.js`](../../tailwind.config.js) : référence des
  classes attendues (couleurs, fonts, fontSize, spacing, borderRadius).
- [`src/input.css`](../../src/input.css) : `@tailwind base/components/utilities` + custom CSS.
- HTML existants (`index.html` + `page/*.html`) : pour repérer toutes les
  classes utilisées.
- Le scaffolding livré par l'Agent 01.

## Outputs

- `next-app/tailwind.config.js` (contient tous les tokens).
- `next-app/app/globals.css` (Tailwind directives + styles globaux
  ex-`src/input.css` + classes utilitaires custom comme `.glass-effect`,
  `.soft-shadow`, `.hover-shadow`).
- `next-app/app/layout.jsx` (root layout : `<html lang="fr">`, fonts
  via `next/font`, balises Material Symbols, Header, Footer).
- `next-app/components/layout/Header.jsx`.
- `next-app/components/layout/Footer.jsx`.
- `next-app/components/ui/BrandLink.jsx`.

## Étapes

### 1. `tailwind.config.js`

Recopier intégralement le contenu de
[`tailwind.config.js`](../../tailwind.config.js) racine, en
**élargissant** le glob `content` :

```js
/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,jsx}",
    "./components/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      colors: { /* … recopier 1:1 depuis l'ancien tailwind.config.js … */ },
      borderRadius: { /* … */ },
      spacing: { /* … */ },
      fontFamily: { /* … */ },
      fontSize: { /* … */ },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};
```

> **Important** : recopier **mot pour mot** les valeurs depuis le
> `tailwind.config.js` actuel. Le moindre écart (par exemple `#a04100`
> vs `#A04100`) crée une dérive visuelle.

Installer le plugin :

```powershell
npm install -D @tailwindcss/forms
```

### 2. `app/globals.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

/* Styles globaux du projet (recopiés depuis index.html <style>) */
.material-symbols-outlined {
  font-variation-settings: "FILL" 0, "wght" 400, "GRAD" 0, "opsz" 24;
}
.glass-effect {
  backdrop-filter: blur(12px);
  background: rgba(255, 255, 255, 0.8);
}
.soft-shadow {
  box-shadow: 0 4px 20px rgba(160, 65, 0, 0.05);
}
.hover-shadow:hover {
  box-shadow: 0 8px 24px rgba(160, 65, 0, 0.1);
}

/* Si src/input.css contient d'autres règles, les recopier ici */
```

### 3. Fonts

Dans `app/layout.jsx`, utiliser `next/font/google` :

```jsx
import { Plus_Jakarta_Sans, Be_Vietnam_Pro } from "next/font/google";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

const vietnam = Be_Vietnam_Pro({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-vietnam",
});
```

Material Symbols n'est pas une font Google standard — charger via
`<link>` dans le layout :

```jsx
<head>
  <link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
  />
</head>
```

### 4. `app/layout.jsx`

```jsx
import "./globals.css";
import { Plus_Jakarta_Sans, Be_Vietnam_Pro } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});
const vietnam = Be_Vietnam_Pro({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-vietnam",
});

export const metadata = {
  title: "Le Plat Béjaïa",
  description: "Livraison de plats à Béjaïa",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={`${jakarta.variable} ${vietnam.variable}`}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
      </head>
      <body className="bg-background text-on-background font-body-md">
        <Header />
        <main className="pt-20">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
```

### 5. Header.jsx

Recopier la structure exacte du `<header>` de
[`index.html`](../../index.html#L27-L43), en remplaçant :

- `class` → `className`
- `<a href="#">` (logo) → `<Link href="/">`
- Boutons "Connexion"/"Inscription" → `<Link href="/connexion">` / `<Link href="/inscription">`
- Icône `shopping_cart` → `<Link href="/panier">`
- Icône `person` → `<Link href="/profil">`
- Liens "Explorer"/"Commandes" → `<Link href="/dashboard">`/`<Link href="/historique">`

```jsx
import Link from "next/link";

export default function Header() {
  return (
    <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="flex justify-between items-center px-6 py-4 max-w-7xl mx-auto">
        <Link className="text-2xl font-black italic text-orange-600 tracking-tighter" href="/">
          Le Plat Béjaïa
        </Link>
        <nav className="hidden md:flex items-center space-x-8 font-plus-jakarta text-sm font-semibold">
          <Link className="text-orange-600 border-b-2 border-orange-600 pb-1" href="/dashboard">Explorer</Link>
          <Link className="text-gray-600 hover:text-orange-500 transition-colors" href="/historique">Commandes</Link>
        </nav>
        <div className="flex items-center space-x-4">
          <Link href="/connexion" className="px-4 py-2 text-label-bold font-plus-jakarta text-orange-600 hover:bg-orange-50 rounded-lg transition-all">
            Connexion
          </Link>
          <Link href="/inscription" className="px-6 py-2 bg-primary-container text-white text-label-bold font-plus-jakarta rounded-lg active:scale-95 duration-200 shadow-md">
            Inscription
          </Link>
          <div className="flex items-center space-x-2 ml-2">
            <Link href="/panier" aria-label="Panier">
              <span className="material-symbols-outlined text-gray-600 cursor-pointer p-2 hover:bg-gray-50 rounded-lg transition-all">shopping_cart</span>
            </Link>
            <Link href="/profil" aria-label="Profil">
              <span className="material-symbols-outlined text-gray-600 cursor-pointer p-2 hover:bg-gray-50 rounded-lg transition-all">person</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
```

> Si l'utilisateur connecté est admin/restaurateur, on pourra plus tard
> conditionner Connexion/Inscription en bouton "Déconnexion". Hors
> périmètre Agent 02 — l'Agent 04 fournira un `getSession()` à
> consommer ici.

### 6. Footer.jsx

Repérer le bloc `<footer>` à la fin de
[`index.html`](../../index.html). Le recopier en JSX, sans changement de
classes.

### 7. Vérification visuelle

- Démarrer `npm run dev`.
- La page d'accueil par défaut générée par `create-next-app` doit
  maintenant s'afficher avec le **header et footer** du projet.
- Comparer côte à côte avec l'ancien `index.html` ouvert dans un
  navigateur : header et footer doivent être pixel-identiques.

## Critères de "Done"

- [ ] `tailwind.config.js` contient tous les tokens de
      `DESIGN.md`/ancien `tailwind.config.js` (couleurs, fontFamily,
      fontSize, spacing, borderRadius), vérifiés par diff.
- [ ] Les classes utilitaires custom (`.glass-effect`, `.soft-shadow`,
      `.hover-shadow`, `.material-symbols-outlined`) fonctionnent.
- [ ] Les fonts Plus Jakarta Sans et Be Vietnam Pro sont chargées
      (vérifier dans devtools Network).
- [ ] Les icônes Material Symbols s'affichent comme glyphes (et non
      comme du texte brut).
- [ ] Header et Footer rendus identiques au visuel d'`index.html`.
- [ ] Aucune `<link>` vers `https://cdn.tailwindcss.com` ne subsiste
      nulle part.

## Dépendances

- Amont : Agent 01.
- Aval : Agents 06, 07 (consomment les composants de layout).

## Notes

- **Mode dark** : `darkMode: "class"` est conservé. L'ancienne app ne
  l'utilisait pas activement (la classe `light` était figée sur
  `<html>`). Conserver ce comportement par défaut.
- Si plus tard on veut simplifier, on pourra extraire un fichier
  `theme.json` lu par `tailwind.config.js` et `DESIGN.md` pour avoir
  une seule source — hors périmètre de la migration.
