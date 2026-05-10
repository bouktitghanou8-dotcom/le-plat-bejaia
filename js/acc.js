// ================================================================
//  Le Plat Béjaïa — acc.js
//  Redirection vers pages/connexion.html si action protégée
// ================================================================

function isLoggedIn() {
  return localStorage.getItem("user") !== null;
}

function isInPageDir() {
  const p = String(window.location.pathname || "").replace(/\\/g, "/");
  return p.includes("/page/");
}

function fromProjectRoot(path) {
  // `path` attendu comme "page/xxx.html" ou "index.html"
  return isInPageDir() ? `../${path}` : path;
}

function requireAuth(next) {
  if (isLoggedIn()) return next();
  window.location.href = fromProjectRoot("page/connexion.html");
}

function go(url) {
  window.location.href = url;
}

function goProtected(url) {
  requireAuth(() => go(url));
}

function normalizeText(s) {
  return (s || "").replace(/\s+/g, " ").trim();
}

function findRestaurantNameFromButton(btn) {
  const card = btn.closest("div");
  if (!card) return null;

  const h3 = card.querySelector("h3");
  const name = normalizeText(h3?.textContent);
  return name || null;
}

function openExternal(url) {
  window.open(url, "_blank", "noopener,noreferrer");
}

function handleNavLinkClick(text) {
  // Pages existantes dans /page
  switch (text) {
    case "Explorer":
      go(fromProjectRoot("page/dashboard_clients.html"));
      return true;
    case "Commandes":
      goProtected(fromProjectRoot("page/historique_commande.html"));
      return true;
    default:
      return false;
  }
}

function parsePrice(text) {
  // "1 200 DA" -> 1200
  const digits = String(text || "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function addToCart({ name, price, qty = 1 }) {
  if (!name) return;

  const key = "cartItems";
  let items = [];
  try {
    items = JSON.parse(localStorage.getItem(key) || "[]");
    if (!Array.isArray(items)) items = [];
  } catch {
    items = [];
  }

  const existing = items.find((it) => it && it.name === name);
  if (existing) {
    existing.qty = Number(existing.qty || 0) + qty;
    // si le prix change, on garde le dernier
    if (price) existing.price = price;
  } else {
    items.push({ name, price: Number(price || 0), qty: Number(qty || 1) });
  }

  localStorage.setItem(key, JSON.stringify(items));
}

function handleClick(e) {
  const target = e.target;
  if (!(target instanceof Element)) return;

  // 0) Logo / nom de marque → retour accueil
  // Plusieurs pages ont "Le Plat Béjaïa" en <div>/<span>/<a href="#">
  // On le rend cliquable sans modifier tous les HTML.
  const brandCandidate = target.closest("a, span, div, h1, h2");
  if (brandCandidate) {
    const brandText = normalizeText(brandCandidate.textContent);
    if (brandText === "Le Plat Béjaïa") {
      e.preventDefault();
      go(fromProjectRoot("index.html"));
      return;
    }
  }

  // 1) Icônes Material (panier, profil)
  const icon = target.closest("span.material-symbols-outlined");
  if (icon) {
    const iconName = normalizeText(icon.textContent);
    if (iconName === "shopping_cart") {
      e.preventDefault();
      goProtected(fromProjectRoot("page/panier.html"));
      return;
    }
    if (iconName === "person") {
      e.preventDefault();
      goProtected(fromProjectRoot("page/profile_clients.html"));
      return;
    }
  }

  // 2) Liens de navigation (souvent href="#")
  const link = target.closest("a");
  if (link) {
    const text = normalizeText(link.textContent);
    const href = link.getAttribute("href");
    const handled = handleNavLinkClick(text);
    if (handled) {
      e.preventDefault();
      return;
    }
    if (href === "#") {
      // évite les ancres mortes
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
  }

  // 3) Boutons
  const btn = target.closest("button");
  if (!btn) return;

  const btnText = normalizeText(btn.textContent);

  // Header auth
  if (btnText === "Connexion") {
    e.preventDefault();
    go(fromProjectRoot("page/connexion.html"));
    return;
  }
  if (btnText === "Inscription") {
    e.preventDefault();
    go(fromProjectRoot("page/inscription.html"));
    return;
  }

  // "Voir tout" (section vedette)
  if (btnText.includes("Voir tout")) {
    e.preventDefault();
    go(fromProjectRoot("page/recherche.html"));
    return;
  }

  // "Commander" (cartes restaurants)
  if (btnText === "Commander") {
    e.preventDefault();
    const restaurantName = findRestaurantNameFromButton(btn);
    if (restaurantName) {
      localStorage.setItem("selectedRestaurant", restaurantName);
    }
    goProtected(fromProjectRoot("page/detail_restaurant.html"));
    return;
  }

  // "Ajouter" (page recherche : ajouter au panier)
  if (btnText === "Ajouter" || btnText.includes("Ajouter au panier")) {
    e.preventDefault();

    const card = btn.closest(".group") || btn.closest(".bg-white");
    const name = normalizeText(card?.querySelector("h3")?.textContent);
    const price =
      parsePrice(card?.querySelector(".text-primary")?.textContent) ||
      parsePrice(card?.querySelector(".text-orange-600")?.textContent);

    requireAuth(() => {
      addToCart({ name, price, qty: 1 });
      go(fromProjectRoot("page/panier.html"));
    });
    return;
  }

  // Menu catégories (detail_restaurant.html) → scroll vers sections
  if (
    btnText === "Entrées" ||
    btnText === "Plats principaux" ||
    btnText === "Desserts" ||
    btnText === "Boissons"
  ) {
    const idByLabel = {
      "Entrées": "menu-entrees",
      "Plats principaux": "menu-plats",
      "Desserts": "menu-desserts",
      "Boissons": "menu-boissons",
    };

    const id = idByLabel[btnText];
    const el = id ? document.getElementById(id) : null;
    if (el) {
      e.preventDefault();
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
  }

  // Laisser un avis → page avis (protégé)
  if (btnText === "Laisser un avis") {
    e.preventDefault();
    goProtected(fromProjectRoot("page/avis.html"));
    return;
  }

  // Annuler la commande (historique_commande.html)
  if (btnText === "Annuler la commande") {
    e.preventDefault();
    requireAuth(() => {
      const ok = window.confirm("Voulez-vous vraiment annuler cette commande ?");
      if (!ok) return;

      // Feedback UI simple
      btn.disabled = true;
      btn.classList.add("opacity-60", "cursor-not-allowed");
      btn.textContent = "Commande annulée";
    });
    return;
  }

  // Boutons App Store / Google Play (promo app)
  if (btnText.includes("App Store")) {
    e.preventDefault();
    openExternal("https://apps.apple.com/");
    return;
  }
  if (btnText.includes("Google Play")) {
    e.preventDefault();
    openExternal("https://play.google.com/store");
    return;
  }
}

function enhanceClickableIcons() {
  document.querySelectorAll("span.material-symbols-outlined").forEach((el) => {
    const iconName = normalizeText(el.textContent);
    if (iconName === "shopping_cart" || iconName === "person") {
      el.style.cursor = "pointer";
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  enhanceClickableIcons();
  document.addEventListener("click", handleClick, { passive: false });
});