// ================================================================
//  Le Plat Béjaïa — route_guard.js
//  Empêche un utilisateur connecté d'accéder aux interfaces qui ne
//  correspondent pas à son rôle. À charger AVANT tout autre script
//  sur la page (idéalement dans <head>) pour rediriger tôt.
// ================================================================

(function () {
  // Pages réservées à un rôle précis (clé = nom de fichier)
  const ROLE_LOCKED_PAGES = {
    "dashboard_admin.html": "admin",
    "dashboard_restaurateur.html": "restaurateur",
  };

  // Pages destinées au parcours client. Un admin ou un restaurateur
  // connecté ne doit pas y accéder — il est renvoyé vers son tableau.
  const CLIENT_ONLY_PAGES = new Set([
    "dashboard_clients.html",
    "detail_restaurant.html",
    "panier.html",
    "paiment_cart.html",
    "confirme_commande.html",
    "suiver_commande.html",
    "historique_commande.html",
    "profile_clients.html",
    "recherche.html",
    "avis.html",
  ]);

  function dashboardFor(role) {
    if (role === "admin") return "dashboard_admin.html";
    if (role === "restaurateur") return "dashboard_restaurateur.html";
    return "dashboard_clients.html";
  }

  function readUser() {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  }

  function currentFilename() {
    const path = String(window.location.pathname || "").replace(/\\/g, "/");
    return path.split("/").pop() || "";
  }

  const filename = currentFilename();
  const user = readUser();
  const token = localStorage.getItem("token") || "";
  const isAuthed = Boolean(user && token);

  // 1) Page verrouillée à un rôle (les dashboards admin / restaurateur)
  const requiredRole = ROLE_LOCKED_PAGES[filename];
  if (requiredRole) {
    if (!isAuthed) {
      window.location.replace("connexion.html");
      return;
    }
    if (user.role !== requiredRole) {
      window.location.replace(dashboardFor(user.role));
      return;
    }
    return; // accès autorisé
  }

  // 2) Pages client : bloquer admin et restaurateur connectés
  if (isAuthed && CLIENT_ONLY_PAGES.has(filename)) {
    if (user.role === "admin" || user.role === "restaurateur") {
      window.location.replace(dashboardFor(user.role));
    }
  }
})();
