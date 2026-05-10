function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function formatOrderDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function statusLabel(status) {
  const map = {
    pending: "En attente",
    confirmed: "Confirmée",
    preparing: "En préparation",
    on_the_way: "En livraison",
    delivered: "Livrée",
    cancelled: "Annulée",
  };
  return map[status] || status || "En cours";
}

async function loadRecentOrders() {
  const section = document.getElementById("recent-orders-section");
  const list = document.getElementById("recent-orders-list");
  if (!section || !list) return;

  const user = getCurrentUser();
  const token = localStorage.getItem("token");
  if (!user || !token || user.role !== "client") {
    section.classList.add("hidden");
    return;
  }

  section.classList.remove("hidden");
  list.innerHTML = `<p class="text-on-surface-variant col-span-full">Chargement de vos commandes...</p>`;

  try {
    const orders = await window.api.get("/orders/my");
    if (!Array.isArray(orders) || orders.length === 0) {
      list.innerHTML = `
        <div class="col-span-full bg-surface-container-lowest rounded-xl p-lg soft-shadow border border-outline-variant/20 text-center">
          <span class="material-symbols-outlined text-4xl text-on-surface-variant mb-2 block">receipt_long</span>
          <p class="text-body-md text-on-surface">Vous n'avez pas encore passé de commande.</p>
          <p class="text-body-md text-on-surface-variant mt-1">Découvrez nos restaurants ci-dessous pour commencer.</p>
        </div>`;
      return;
    }

    list.innerHTML = orders
      .slice(0, 3)
      .map((o) => {
        const total = Number(o.total_amount || 0);
        const totalLabel = `${total.toLocaleString("fr-FR")} DA`;
        const date = formatOrderDate(o.created_at);
        const restaurant = o.restaurant_name || "Restaurant";
        const label = statusLabel(o.status);
        return `
          <div class="bg-surface-container-lowest rounded-xl p-md soft-shadow hover-shadow transition-all border border-outline-variant/20">
            <div class="flex items-start justify-between mb-2 gap-2">
              <div class="min-w-0">
                <h3 class="font-headline-md text-on-background truncate">${restaurant}</h3>
                <p class="text-label-sm text-on-surface-variant mt-1">Commande #${o.id} &middot; ${date}</p>
              </div>
              <span class="shrink-0 bg-primary-container/15 text-primary px-2 py-1 rounded-full text-xs font-label-bold">${label}</span>
            </div>
            <div class="flex items-center justify-between mt-md pt-md border-t border-outline-variant/20">
              <span class="text-on-surface-variant text-sm">Total</span>
              <span class="font-label-bold text-on-surface">${totalLabel}</span>
            </div>
          </div>`;
      })
      .join("");
  } catch (error) {
    list.innerHTML = `<p class="text-error col-span-full">Impossible de charger vos commandes : ${error.message}</p>`;
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  const cartBtn = document.querySelector('[data-icon="shopping_cart"]')?.parentElement;
  const profileBtn = document.querySelector('[data-icon="person"]')?.parentElement;
  const searchInput = document.querySelector('input[type="text"]');
  const grid = document.querySelector("section.grid");

  if (cartBtn) cartBtn.addEventListener("click", () => (window.location.href = "panier.html"));
  if (profileBtn) profileBtn.addEventListener("click", () => (window.location.href = "profile_clients.html"));

  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const query = searchInput.value.trim();
        window.location.href = `recherche.html?q=${encodeURIComponent(query)}`;
      }
    });
  }

  if (window.api) {
    loadRecentOrders();
  }

  if (!grid || !window.api) return;
  grid.innerHTML = "<p>Chargement des restaurants...</p>";

  try {
    const restaurants = await window.api.get("/restaurants");
    if (!restaurants.length) {
      grid.innerHTML = "<p>Aucun restaurant disponible.</p>";
      return;
    }

    grid.innerHTML = restaurants
      .map((r) => {
        const rating = Number(r.avg_rating || 0).toFixed(1);
        const delivery = Number(r.delivery_fee || 0) === 0 ? "Gratuit" : `${Number(r.delivery_fee)} DA`;
        return `
          <div class="bg-surface-container-lowest rounded-xl overflow-hidden soft-shadow hover-shadow transition-all group cursor-pointer" data-id="${r.id}">
            <div class="h-48 relative overflow-hidden">
              <img class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" src="${r.image_url || "https://picsum.photos/600/400"}" alt="${r.name}"/>
            </div>
            <div class="p-4">
              <div class="flex justify-between items-start mb-2">
                <h3 class="font-headline-md text-headline-md text-on-background">${r.name}</h3>
                <div class="flex items-center gap-1 bg-orange-50 text-orange-700 px-2 py-1 rounded-lg text-sm font-bold">
                  <span class="material-symbols-outlined text-sm" style="font-variation-settings: 'FILL' 1;">star</span>
                  <span>${rating}</span>
                </div>
              </div>
              <div class="flex items-center gap-4 text-on-surface-variant text-sm">
                <div class="flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm">schedule</span>
                  <span>20-40 min</span>
                </div>
                <div class="flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm">delivery_dining</span>
                  <span>${delivery}</span>
                </div>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    grid.querySelectorAll(".group").forEach((card) => {
      card.addEventListener("click", () => {
        const id = card.getAttribute("data-id");
        localStorage.setItem("selectedRestaurantId", id || "");
        window.location.href = "detail_restaurant.html";
      });
    });
  } catch (error) {
    grid.innerHTML = `<p class="text-red-600">Erreur: ${error.message}</p>`;
  }
});