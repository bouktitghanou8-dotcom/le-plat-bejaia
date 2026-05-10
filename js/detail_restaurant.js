document.addEventListener("DOMContentLoaded", async () => {
  const selectedRestaurantId = Number(localStorage.getItem("selectedRestaurantId") || 0);
  if (!selectedRestaurantId || !window.api) return;

  const nameEl = document.getElementById("restaurantName");
  const categoryEl = document.getElementById("restaurantCategory");
  const addressEl = document.getElementById("restaurantAddress");

  const sections = {
    entrees: { contentId: "content-entrees", countId: "count-entrees" },
    plats: { contentId: "content-plats", countId: "count-plats" },
    desserts: { contentId: "content-desserts", countId: "count-desserts" },
    boissons: { contentId: "content-boissons", countId: "count-boissons" },
  };

  function normalizeCategory(cat) {
    const c = String(cat || "").toLowerCase();
    if (c.includes("entrée") || c.includes("entree")) return "entrees";
    if (c.includes("boisson")) return "boissons";
    if (c.includes("dessert")) return "desserts";
    return "plats";
  }

  function renderItems(items) {
    if (!items.length) {
      return `<div class="bg-white dark:bg-gray-900 rounded-xl p-md border border-gray-100 dark:border-gray-800 text-gray-500 dark:text-gray-400">Aucun article disponible pour cette catégorie.</div>`;
    }
    return `<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
      ${items
        .map(
          (item) => `
        <div class="bg-white dark:bg-gray-900 rounded-xl overflow-hidden shadow-[0px_4px_20px_0px_rgba(160,65,0,0.05)] border border-gray-100 dark:border-gray-800">
          <div class="h-40 overflow-hidden bg-gray-100">
            <img src="${item.image_url || "https://picsum.photos/600/400"}" alt="${item.name}" class="w-full h-full object-cover" />
          </div>
          <div class="p-md">
            <div class="flex justify-between items-start mb-2">
              <h3 class="font-headline-md text-[18px]">${item.name}</h3>
              <span class="font-label-bold text-orange-600">${Number(item.price).toLocaleString()} DA</span>
            </div>
            <p class="text-gray-500 dark:text-gray-400 font-body-md text-sm line-clamp-2 mb-md">${item.description || "Description non disponible."}</p>
            <button class="w-full bg-primary hover:bg-primary-container text-white py-2 rounded-lg font-label-bold">Ajouter au panier</button>
          </div>
        </div>`
        )
        .join("")}
    </div>`;
  }

  try {
    const restaurants = await window.api.get("/restaurants");
    const restaurant = restaurants.find((r) => Number(r.id) === selectedRestaurantId);
    if (restaurant) {
      if (nameEl) nameEl.textContent = restaurant.name;
      if (categoryEl) categoryEl.textContent = `${restaurant.category || "Cuisine variée"} • Livraison ${Number(restaurant.delivery_fee || 0).toLocaleString()} DA`;
      if (addressEl) addressEl.textContent = "Béjaïa";
    }

    const menu = await window.api.get(`/restaurants/${selectedRestaurantId}/menu`);
    const grouped = { entrees: [], plats: [], desserts: [], boissons: [] };
    menu.forEach((m) => {
      grouped[normalizeCategory(m.category)].push(m);
    });

    Object.entries(sections).forEach(([key, cfg]) => {
      const contentEl = document.getElementById(cfg.contentId);
      const countEl = document.getElementById(cfg.countId);
      const items = grouped[key] || [];
      if (countEl) countEl.textContent = `${items.length} article${items.length > 1 ? "s" : ""}`;
      if (contentEl) contentEl.innerHTML = renderItems(items);
    });
  } catch (error) {
    if (nameEl) nameEl.textContent = "Erreur chargement restaurant";
    if (categoryEl) categoryEl.textContent = error.message;
  }
});
