document.addEventListener("DOMContentLoaded", async () => {
  const user = JSON.parse(localStorage.getItem("user") || "null");
  const loginSection = document.getElementById("restaurantLoginSection");
  const loginForm = document.getElementById("restaurantLoginForm");
  const loginError = document.getElementById("restaurantLoginError");
  const dashboardMain = document.querySelector("main");

  const restaurantInfoEl = document.getElementById("restaurantInfo");
  const menuItemsEl = document.getElementById("menuItems");
  const ordersEl = document.getElementById("orders");
  const createMenuForm = document.getElementById("createMenuForm");
  const logoutBtn = document.getElementById("logoutBtn");
  const menuImageFile = document.getElementById("menuImageFile");
  const menuImageUrl = document.getElementById("menuImageUrl");
  const menuImagePreview = document.getElementById("menuImagePreview");
  const menuImageError = document.getElementById("menuImageError");

  if (window.imageUpload && menuImageFile && menuImageUrl) {
    window.imageUpload.bind({
      fileInput: menuImageFile,
      urlInput: menuImageUrl,
      previewImg: menuImagePreview,
      errorEl: menuImageError,
    });
  }

  async function loadData() {
    const restaurant = await window.api.get("/restaurant/me");
    restaurantInfoEl.innerHTML = `<p class="font-semibold">#${restaurant.id} - ${restaurant.name}</p><p class="text-sm text-gray-500">${restaurant.category} - livraison ${restaurant.delivery_fee} DA</p>`;

    const menuItems = await window.api.get("/restaurant/menu-items");
    menuItemsEl.innerHTML = menuItems
      .map(
        (m) => `<div class="border rounded p-3">
        <p class="font-semibold">#${m.id} - ${m.name}</p>
        ${m.image_url ? `<img src="${m.image_url}" alt="${m.name}" class="w-24 h-24 object-cover rounded mt-2 mb-2" />` : ""}
        <p class="text-sm text-gray-500">${m.category} - ${m.price} DA - ${m.is_available ? "disponible" : "indisponible"}</p>
      </div>`
      )
      .join("");

    const orders = await window.api.get("/restaurant/orders");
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
            <p class="font-semibold">Commande #${o.id} - ${o.client_name}</p>
            <p class="text-sm text-gray-500">${o.total_amount} DA - ${o.payment_method} - ${o.delivery_address || "adresse non définie"}</p>
          </div>
          <select class="border rounded p-1" data-order-id="${o.id}" data-current-status="${o.status}">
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
  }

  createMenuForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(createMenuForm);
    try {
      await window.api.post("/restaurant/menu-items", {
        name: fd.get("name"),
        price: Number(fd.get("price")),
        category: fd.get("category"),
        description: fd.get("description"),
        image_url: fd.get("image_url"),
      });
      createMenuForm.reset();
      if (menuImagePreview) {
        menuImagePreview.removeAttribute("src");
        menuImagePreview.classList.add("hidden");
      }
      if (menuImageError) menuImageError.textContent = "";
      await loadData();
    } catch (error) {
      alert(error.message);
    }
  });

  logoutBtn?.addEventListener("click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.reload();
  });

  function showLoginMode() {
    if (loginSection) loginSection.style.display = "block";
    if (dashboardMain) dashboardMain.style.display = "none";
  }

  function showDashboardMode() {
    if (loginSection) loginSection.style.display = "none";
    if (dashboardMain) dashboardMain.style.display = "block";
  }

  if (!user || user.role !== "restaurateur" || !localStorage.getItem("token")) {
    showLoginMode();
  } else {
    showDashboardMode();
    try {
      await loadData();
    } catch (error) {
      restaurantInfoEl.innerHTML = `<p class="text-red-600">${error.message}</p>`;
    }
  }

  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(loginForm);
    loginError.textContent = "";
    try {
      const data = await window.api.post("/auth/login", {
        email: String(fd.get("email") || "").trim(),
        password: String(fd.get("password") || "").trim(),
      });
      if (data.user.role !== "restaurateur") {
        throw new Error("Ce compte n'est pas un restaurateur.");
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      showDashboardMode();
      await loadData();
    } catch (error) {
      loginError.textContent = error.message || "Connexion impossible.";
    }
  });
});
