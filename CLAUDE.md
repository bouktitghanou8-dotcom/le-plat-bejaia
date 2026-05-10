# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

"Le Plat Béjaïa" — a multi-restaurant food delivery web app for Béjaïa, Algeria. UI text and identifiers are in **French**; preserve French in user-facing strings, error messages, and seed data.

## Commands

Backend (Express + MySQL):
```powershell
npm install
# One-time DB setup — note: schema.sql DROPs and recreates the multi_restaurant database, including seed data
mysql -u root -p < backend/sql/schema.sql
# Configure environment
Copy-Item .env.example .env   # then edit DB_* and JWT_SECRET
npm start                     # node backend/server.js
npm run start:dev             # node --watch (auto-restart)
```

Frontend (Tailwind):
```powershell
npx tailwindcss -i ./src/input.css -o ./dist/styles.css --watch   # dev
npm run build:css                                                  # production (minified)
```

Static pages are opened directly in a browser (no bundler). The frontend talks to the backend via `window.API_BASE_URL` (defaults to `http://localhost:3000/api`). To point at a different host, set `window.API_BASE_URL` before `js/api.js` loads.

There is no test suite, linter, or CI configured.

## Architecture

### Three-tier, no framework

- **Static HTML pages** in `page/` and `index.html` (the landing page) — no SPA, no router; navigation is plain `window.location.href` between `.html` files.
- **Vanilla JS** in `js/` (shared, loaded via `../js/<name>.js` from pages) and a few page-local scripts in `page/` (`panier.js`, `dashclient.js`, `confirme_command.js`).
- **Single-file Express backend** at [backend/server.js](backend/server.js) — all routes, auth middleware, and SQL live in one file. MySQL via `mysql2/promise` connection pool. Auth is JWT in `Authorization: Bearer …`, persisted client-side in `localStorage`.

### Roles and routing

Three roles defined in the `users.role` enum and enforced via `requireRole(...)`:
- `admin` → `/api/admin/*`, redirected to `dashboard_admin.html` after login
- `restaurateur` → `/api/restaurant/*`, redirected to `dashboard_restaurateur.html`
- `client` → `/api/orders`, `/api/orders/my`, redirected to `dashboard_clients.html`

Role-based redirect lives in [js/conn.js](js/conn.js). The JWT payload uses key `restaurantId` (camelCase), but DB columns and API JSON use `restaurant_id` — both forms appear and need to match the side they're on.

**Known role-name inconsistency:** [backend/server.js:370](backend/server.js#L370) checks `req.user?.role === "restaurant"` (singular, no -eur) inside `PATCH /api/admin/orders/:id/status`, but the actual role string everywhere else is `restaurateur`. Restaurateurs currently bypass the per-restaurant ownership check on that endpoint. Don't "fix" it without confirming intent — it may be a latent bug or an intentional admin-only path.

### Frontend conventions

> **For any frontend work** (new pages, new components, redesigns, visual polish, animations, layout changes), follow the [Frontend design guidelines](#frontend-design-guidelines) section at the bottom of this file. That section is Anthropic's official `frontend-design` skill — apply its principles within this project's existing constraints (DESIGN.md tokens, French UI text, the two-Tailwind-setup footgun documented above).

- **`js/api.js`** exposes `window.api.{get,post,patch}` and automatically attaches the bearer token from `localStorage["token"]`. Page scripts assume this is loaded first.
- **`js/acc.js`** is a global click delegator loaded on most pages. It interprets **button/link text content in French** (e.g. `"Connexion"`, `"Inscription"`, `"Commander"`, `"Ajouter"`, `"Voir tout"`, `"Laisser un avis"`) to perform navigation and cart actions. If you change visible button text, update `acc.js` to match — silent navigation breakage is the typical symptom.
- **localStorage keys** used across pages: `token`, `user` (JSON), `cartItems` (array of `{name, price, qty}`), `selectedRestaurant`, `selectedRestaurantId`. Treat these as the de-facto cross-page contract.
- **Path helper:** `acc.js` uses `fromProjectRoot()` to prefix `../` when running from `/page/`, since `index.html` is at the project root and dashboard pages are one level deeper.

### Styling — two parallel Tailwind setups

This is a footgun. The project has both:
1. A **local Tailwind build** (`src/input.css` → `dist/styles.css`) configured via [tailwind.config.js](tailwind.config.js). Only `index.html` is in the `content` array, so utility classes used **only in `page/*.html` will be purged** from the local build.
2. **Tailwind CDN** (`https://cdn.tailwindcss.com?plugins=forms,container-queries`) loaded by every file in `page/`, with the design tokens duplicated inline in each HTML `<script id="tailwind-config">` block.

The design tokens (colors, fontFamily, fontSize, spacing, borderRadius) come from [DESIGN.md](DESIGN.md) frontmatter and are mirrored in `tailwind.config.js` and in each page's inline config. When adding or changing a token, update **all three** sources or styling will diverge between the landing page and dashboards.

### Database

Schema in [backend/sql/schema.sql](backend/sql/schema.sql). Key relations:
- `users.restaurant_id` → `restaurants.id` (links a `restaurateur` account to the restaurant they manage).
- `orders` has `client_id` and `restaurant_id`; `order_items` rows are inserted in a transaction inside `POST /api/orders` after revalidating each `menu_items.price` server-side (don't trust client-supplied prices).
- `reviews` table exists in the schema but has no API routes yet.

The schema script is destructive (`DROP DATABASE IF EXISTS multi_restaurant`) and ships with seeded restaurants, menu items, and two test users (`admin@leplat.dz` / `admin123`, `client@test.com` / `client123`). Re-running it wipes all data.

## Frontend design guidelines

> Source: Anthropic's official `frontend-design` skill (verbatim from `plugins/frontend-design/skills/frontend-design/SKILL.md` in [anthropics/claude-code](https://github.com/anthropics/claude-code/tree/main/plugins/frontend-design)). Apply this whenever building or modifying UI in `index.html` or `page/*.html`.

This skill guides creation of distinctive, production-grade frontend interfaces that avoid generic "AI slop" aesthetics. Implement real working code with exceptional attention to aesthetic details and creative choices.

The user provides frontend requirements: a component, page, application, or interface to build. They may include context about the purpose, audience, or technical constraints.

### Design Thinking

Before coding, understand the context and commit to a BOLD aesthetic direction:
- **Purpose**: What problem does this interface solve? Who uses it?
- **Tone**: Pick an extreme: brutally minimal, maximalist chaos, retro-futuristic, organic/natural, luxury/refined, playful/toy-like, editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel, industrial/utilitarian, etc. There are so many flavors to choose from. Use these for inspiration but design one that is true to the aesthetic direction.
- **Constraints**: Technical requirements (framework, performance, accessibility).
- **Differentiation**: What makes this UNFORGETTABLE? What's the one thing someone will remember?

**CRITICAL**: Choose a clear conceptual direction and execute it with precision. Bold maximalism and refined minimalism both work - the key is intentionality, not intensity.

Then implement working code (HTML/CSS/JS, React, Vue, etc.) that is:
- Production-grade and functional
- Visually striking and memorable
- Cohesive with a clear aesthetic point-of-view
- Meticulously refined in every detail

### Frontend Aesthetics Guidelines

Focus on:
- **Typography**: Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt instead for distinctive choices that elevate the frontend's aesthetics; unexpected, characterful font choices. Pair a distinctive display font with a refined body font.
- **Color & Theme**: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes.
- **Motion**: Use animations for effects and micro-interactions. Prioritize CSS-only solutions for HTML. Use Motion library for React when available. Focus on high-impact moments: one well-orchestrated page load with staggered reveals (animation-delay) creates more delight than scattered micro-interactions. Use scroll-triggering and hover states that surprise.
- **Spatial Composition**: Unexpected layouts. Asymmetry. Overlap. Diagonal flow. Grid-breaking elements. Generous negative space OR controlled density.
- **Backgrounds & Visual Details**: Create atmosphere and depth rather than defaulting to solid colors. Add contextual effects and textures that match the overall aesthetic. Apply creative forms like gradient meshes, noise textures, geometric patterns, layered transparencies, dramatic shadows, decorative borders, custom cursors, and grain overlays.

NEVER use generic AI-generated aesthetics like overused font families (Inter, Roboto, Arial, system fonts), cliched color schemes (particularly purple gradients on white backgrounds), predictable layouts and component patterns, and cookie-cutter design that lacks context-specific character.

Interpret creatively and make unexpected choices that feel genuinely designed for the context. No design should be the same. Vary between light and dark themes, different fonts, different aesthetics. NEVER converge on common choices (Space Grotesk, for example) across generations.

**IMPORTANT**: Match implementation complexity to the aesthetic vision. Maximalist designs need elaborate code with extensive animations and effects. Minimalist or refined designs need restraint, precision, and careful attention to spacing, typography, and subtle details. Elegance comes from executing the vision well.

Remember: Claude is capable of extraordinary creative work. Don't hold back, show what can truly be created when thinking outside the box and committing fully to a distinctive vision.

### Project-specific reconciliation (Le Plat Béjaïa)

The skill's defaults sometimes conflict with what already exists in this repo. When they do, project rules win:

- **Design tokens are locked.** Colors, fontFamily, fontSize, spacing, and borderRadius are defined in [DESIGN.md](DESIGN.md) and mirrored in `tailwind.config.js` + each page's inline `<script id="tailwind-config">`. Do **not** invent new tokens for one-off pages — extend DESIGN.md and propagate to all three sources (see "Styling — two parallel Tailwind setups" above).
- **If DESIGN.md uses a font the skill warns against** (Inter, Roboto, system stacks): treat changing it as a design decision that requires the user's approval, not a free-hand swap. Propose the change, don't ship it.
- **French-first content.** All UI strings stay in French. The skill's "editorial/magazine" or "luxury/refined" tones are fine — just write the copy in French and remember [js/acc.js](js/acc.js) keys off French button text (`"Connexion"`, `"Commander"`, etc.).
- **No build step on dashboard pages.** `page/*.html` uses Tailwind CDN, so any custom CSS animations, gradients, or `@layer` rules must work with CDN Tailwind (no `@apply` against custom utilities that aren't compiled). For complex effects, inline `<style>` blocks per page are acceptable.
- **Apply to scope.** When the user asks for a small visual tweak (e.g., "make this button rounder"), don't redesign the whole page — apply the skill's *principles* (intentionality, cohesion) at the scope of the request.
