document.addEventListener("DOMContentLoaded", async () => {
  const user = JSON.parse(localStorage.getItem("user") || "null");

  const statsEl = document.getElementById("stats");
  const ordersEl = document.getElementById("orders");
  const restaurantsEl = document.getElementById("restaurants");
  const usersEl = document.getElementById("users");
  const createUserForm = document.getElementById("createUserForm");
  const createRestaurantForm = document.getElementById("createRestaurantForm");
  const userRestaurantSelect = document.getElementById("userRestaurantSelect");
  const refreshRestaurantIdsBtn = document.getElementById("refreshRestaurantIdsBtn");
  const restaurantIdsHint = document.getElementById("restaurantIdsHint");
  const restaurantImageFile = document.getElementById("restaurantImageFile");
  const restaurantImageUrl = document.getElementById("restaurantImageUrl");
  const restaurantImagePreview = document.getElementById("restaurantImagePreview");
  const restaurantImageError = document.getElementById("restaurantImageError");

  if (window.imageUpload && restaurantImageFile && restaurantImageUrl) {
    window.imageUpload.bind({
      fileInput: restaurantImageFile,
      urlInput: restaurantImageUrl,
      previewImg: restaurantImagePreview,
      errorEl: restaurantImageError,
    });
  }
  const loginBtn = document.getElementById("loginBtn");
  const logoutBtn = document.getElementById("logoutBtn");
  const roleSelect = createUserForm?.querySelector('select[name="role"]');

  function updateRestaurantFieldState() {
    if (!roleSelect || !userRestaurantSelect) return;
    const isRestaurantRole = roleSelect.value === "restaurateur";
    userRestaurantSelect.disabled = !isRestaurantRole;
    userRestaurantSelect.required = isRestaurantRole;
  }

  async function hydrateRestaurantIds() {
    const restaurants = await window.api.get("/admin/restaurants");
    if (userRestaurantSelect) {
      userRestaurantSelect.innerHTML = `<option value="">restaurant_id (si restaurateur)</option>` +
        restaurants.map((r) => `<option value="${r.id}">#${r.id} - ${r.name}</option>`).join("");
    }
    if (restaurantIdsHint) {
      restaurantIdsHint.textContent = restaurants.length
        ? `IDs disponibles: ${restaurants.map((r) => `#${r.id} ${r.name}`).join(" | ")}`
        : "Aucun restaurant disponible. Créez d'abord un restaurant.";
    }
    return restaurants;
  }

  function card(label, value) {
    return `<div class="bg-white rounded-xl p-4 shadow"><p class="text-sm text-gray-500">${label}</p><p class="text-2xl font-bold">${value}</p></div>`;
  }

  async function loadData() {
    const stats = await window.api.get("/admin/stats");
    statsEl.innerHTML = [
      card("Clients", stats.clients),
      card("Restaurants", stats.restaurants),
      card("Commandes", stats.orders),
      card("CA", `${Number(stats.revenue).toLocaleString()} DA`),
    ].join("");

    const orders = await window.api.get("/admin/orders");
    ordersEl.innerHTML = orders
      .map((o) => {
        const cancelLocked = o.status === "on_the_way" || o.status === "delivered";
        const options = ["pending", "confirmed", "preparing", "on_the_way", "delivered", "cancelled"]
          .map((s) => {
            const selected = s === o.status ? "selected" : "";
            const disabled = s === "cancelled" && cancelLocked ? "disabled" : "";
            return `<option value="${s}" ${selected} ${disabled}>${s}</option>`;
          })
          .join("");
        return `<div class="border rounded p-3 flex items-center justify-between">
        <div>
          <p class="font-semibold">#${o.id} - ${o.client_name}</p>
          <p class="text-sm text-gray-500">${o.restaurant_name} - ${o.total_amount} DA</p>
        </div>
        <select data-order-id="${o.id}" data-current-status="${o.status}" class="border rounded p-1">
          ${options}
        </select>
      </div>`;
      })
      .join("");

    ordersEl.querySelectorAll("select[data-order-id]").forEach((select) => {
      select.addEventListener("change", async () => {
        const id = select.getAttribute("data-order-id");
        const previous = select.getAttribute("data-current-status");
        const next = select.value;
        try {
          await window.api.patch(`/admin/orders/${id}/status`, { status: next });
          select.setAttribute("data-current-status", next);
        } catch (error) {
          alert(error.message || "Mise à jour du statut impossible.");
          select.value = previous;
        }
      });
    });

    const restaurants = await hydrateRestaurantIds();
    restaurantsEl.innerHTML = restaurants
      .map(
        (r) => `<div class="border rounded p-3">
          <p class="font-semibold">#${r.id} - ${r.name}</p>
          <p class="text-sm text-gray-500">${r.category} - livraison ${r.delivery_fee} DA - actif: ${r.is_active ? "oui" : "non"}</p>
        </div>`
      )
      .join("");

    const users = await window.api.get("/admin/users");
    usersEl.innerHTML = users
      .map(
        (u) => `<div class="border rounded p-3">
          <p class="font-semibold">#${u.id} - ${u.name} (${u.role})</p>
          <p class="text-sm text-gray-500">${u.email} ${u.restaurant_id ? `- restaurant_id: ${u.restaurant_id}` : ""}</p>
        </div>`
      )
      .join("");
  }

  createUserForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(createUserForm);
    try {
      const role = fd.get("role");
      const restaurantId = fd.get("restaurantId") ? Number(fd.get("restaurantId")) : null;
      await window.api.post("/admin/users", {
        name: fd.get("name"),
        email: fd.get("email"),
        phone: fd.get("phone"),
        password: fd.get("password"),
        role,
        restaurantId: role === "restaurateur" ? restaurantId : null,
      });
      createUserForm.reset();
      updateRestaurantFieldState();
      await loadData();
    } catch (error) {
      alert(error.message);
    }
  });

  createRestaurantForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(createRestaurantForm);
    try {
      await window.api.post("/admin/restaurants", {
        name: fd.get("name"),
        category: fd.get("category"),
        description: fd.get("description"),
        delivery_fee: Number(fd.get("delivery_fee") || 0),
        image_url: fd.get("image_url"),
      });
      createRestaurantForm.reset();
      if (restaurantImagePreview) {
        restaurantImagePreview.removeAttribute("src");
        restaurantImagePreview.classList.add("hidden");
      }
      if (restaurantImageError) restaurantImageError.textContent = "";
      await loadData();
    } catch (error) {
      alert(error.message);
    }
  });

  loginBtn?.addEventListener("click", () => {
    window.location.href = "connexion.html";
  });

  logoutBtn?.addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "connexion.html";
  });

  // Dashboard visible sans connexion; les actions admin nécessitent un token valide côté API.
  const isAdminLoggedIn = Boolean(user && user.role === "admin" && localStorage.getItem("token"));

  roleSelect?.addEventListener("change", updateRestaurantFieldState);
  refreshRestaurantIdsBtn?.addEventListener("click", async () => {
    try {
      await hydrateRestaurantIds();
      updateRestaurantFieldState();
    } catch (error) {
      if (restaurantIdsHint) restaurantIdsHint.textContent = `Erreur chargement IDs: ${error.message}`;
    }
  });

  updateRestaurantFieldState();
  if (!isAdminLoggedIn) {
    if (loginBtn) loginBtn.style.display = "inline-flex";
    if (logoutBtn) logoutBtn.style.display = "none";
    statsEl.innerHTML = `<div class="bg-white rounded-xl p-4 shadow md:col-span-4">
      <p class="text-red-600 font-semibold">Non connecté en admin.</p>
      <p class="text-gray-600 text-sm">Connecte-toi via <strong>connexion.html</strong> avec un compte admin, puis reviens ici.</p>
    </div>`;
    return;
  }

  if (loginBtn) loginBtn.style.display = "none";
  if (logoutBtn) logoutBtn.style.display = "inline-flex";

  try {
    await loadData();
  } catch (error) {
    statsEl.innerHTML = `<p class="text-red-600">${error.message}</p>`;
  }
});
