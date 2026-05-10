document.addEventListener("DOMContentLoaded", () => {

  // ============================================
  // STOCKAGE PANIER (localStorage)
  // ============================================
  const CART_KEY = "cartItems";

  const FRAIS_LIVRAISON = 200;
  const REDUCTION       = 150;

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((it) => it && typeof it.name === "string")
        .map((it) => ({
          name: String(it.name),
          price: Number(it.price || 0),
          qty: Math.max(1, Number(it.qty || 1)),
        }));
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }

  function updateBadgeCount(count) {
    const badge = document.querySelector(".relative.group span.absolute");
    if (badge) badge.textContent = String(count);
  }

  function makeCartItemElement({ name, price, qty }) {
    const safeName = String(name);
    const unitPrice = Number(price || 0);
    const initialQty = Math.max(1, Number(qty || 1));

    const el = document.createElement("div");
    el.className =
      "bg-surface-container-lowest p-md rounded-xl flex gap-md shadow-[0px_4px_20px_rgba(160,65,0,0.05)] border border-surface-container transition-all hover:shadow-[0px_8px_24px_rgba(160,65,0,0.1)]";
    el.dataset.name = safeName;
    el.dataset.unitPrice = String(unitPrice);

    el.innerHTML = `
      <div class="w-32 h-32 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100 flex items-center justify-center">
        <span class="material-symbols-outlined text-gray-400" style="font-size:40px;">restaurant</span>
      </div>
      <div class="flex flex-col justify-between flex-grow py-1">
        <div>
          <div class="flex justify-between items-start">
            <h3 class="font-headline-md text-headline-md">${safeName}</h3>
            <button class="text-on-surface-variant hover:text-error transition-colors" type="button">
              <span class="material-symbols-outlined">delete</span>
            </button>
          </div>
          <p class="font-label-sm text-label-sm text-on-surface-variant mt-xs">Article ajouté</p>
        </div>
        <div class="flex justify-between items-end">
          <div class="flex items-center bg-gray-50 rounded-lg p-1 border border-gray-100">
            <button class="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white hover:shadow-sm text-primary transition-all active:scale-90" type="button">
              <span class="material-symbols-outlined text-[20px]">remove</span>
            </button>
            <span class="px-4 font-label-bold text-label-bold">${initialQty}</span>
            <button class="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white hover:shadow-sm text-primary transition-all active:scale-90" type="button">
              <span class="material-symbols-outlined text-[20px]">add</span>
            </button>
          </div>
          <div class="text-right">
            <span class="font-headline-md text-headline-md text-primary">${(unitPrice * initialQty).toLocaleString()} DA</span>
          </div>
        </div>
      </div>
    `;

    return el;
  }

  // ============================================
  // RÉCUPÉRER LES ITEMS
  // Dans le HTML: <div class="lg:col-span-8 space-y-md">
  //   <div class="bg-surface-container-lowest ...">  ← item direct enfant
  // ============================================
  function getItems() {
    const container = document.querySelector(".lg\\:col-span-8.space-y-md");
    if (!container) return [];
    return Array.from(container.children);
  }

  // ============================================
  // RECALCULER TOTAL
  // ============================================
  function recalculerTotal() {
    let sousTotal = 0;

    getItems().forEach(item => {
      const qtyEl  = item.querySelector(".px-4.font-label-bold");
      const prixEl = item.querySelector(".text-primary");

      if (!qtyEl || !prixEl) return;

      const qty          = parseInt(qtyEl.textContent.trim()) || 1;
      const prixUnitaire = Number(item.dataset.unitPrice || 0);
      const totalItem    = prixUnitaire * qty;

      prixEl.textContent = totalItem.toLocaleString() + " DA";
      sousTotal += totalItem;
    });

    // Mettre à jour sidebar
    const lignes = document.querySelectorAll(".space-y-md.border-b .flex.justify-between");
    if (lignes[0]) lignes[0].querySelector("span:last-child").textContent = sousTotal.toLocaleString() + " DA";
    if (lignes[1]) lignes[1].querySelector("span:last-child").textContent = FRAIS_LIVRAISON + " DA";
    if (lignes[2]) lignes[2].querySelector("span:last-child").textContent = "-" + REDUCTION + " DA";

    const totalFinal = sousTotal + FRAIS_LIVRAISON - REDUCTION;
    const totalEl    = document.querySelector(".flex.justify-between.items-center.mb-xl span:last-child");
    if (totalEl) totalEl.textContent = totalFinal.toLocaleString() + " DA";
  }

  // ============================================
  // SUPPRIMER UN ITEM
  // ============================================
  function supprimerItem(item) {
    // sync storage
    const name = item.dataset.name;
    if (name) {
      const items = loadCart().filter((it) => it.name !== name);
      saveCart(items);
      updateBadgeCount(items.reduce((sum, it) => sum + Number(it.qty || 0), 0));
    }

    item.style.transition = "opacity 0.3s ease, transform 0.3s ease";
    item.style.opacity    = "0";
    item.style.transform  = "translateX(30px)";
    setTimeout(() => {
      item.remove();
      recalculerTotal();
      verifierPanierVide();
    }, 300);
  }

  // ============================================
  // ATTACHER ÉVÉNEMENTS SUR UN ITEM
  // Ordre dans HTML:
  //   btns[0] = corbeille (delete)
  //   btns[1] = remove (-)
  //   btns[2] = add (+)
  // ============================================
  function attacherEvenements(item) {
    const btns      = item.querySelectorAll("button");
    const deleteBtn = btns[0];
    const minusBtn  = btns[1];
    const plusBtn   = btns[2];
    const qtyEl     = item.querySelector(".px-4.font-label-bold");

    if (!qtyEl) return;

    // Bouton corbeille
    if (deleteBtn) {
      deleteBtn.addEventListener("click", () => supprimerItem(item));
    }

    // Bouton -
    if (minusBtn) {
      minusBtn.addEventListener("click", () => {
        let qty = parseInt(qtyEl.textContent.trim()) || 1;
        if (qty > 1) {
          qty--;
          qtyEl.textContent = qty;
          // sync storage
          const name = item.dataset.name;
          if (name) {
            const items = loadCart();
            const it = items.find((x) => x.name === name);
            if (it) it.qty = qty;
            saveCart(items);
            updateBadgeCount(items.reduce((sum, x) => sum + Number(x.qty || 0), 0));
          }
          recalculerTotal();
        } else {
          supprimerItem(item);
        }
      });
    }

    // Bouton +
    if (plusBtn) {
      plusBtn.addEventListener("click", () => {
        let qty = parseInt(qtyEl.textContent.trim()) || 1;
        qty++;
        qtyEl.textContent = qty;
        // sync storage
        const name = item.dataset.name;
        if (name) {
          const items = loadCart();
          const it = items.find((x) => x.name === name);
          if (it) it.qty = qty;
          saveCart(items);
          updateBadgeCount(items.reduce((sum, x) => sum + Number(x.qty || 0), 0));
        }
        recalculerTotal();
      });
    }
  }

  // ============================================
  // VÉRIFIER SI PANIER VIDE
  // ============================================
  function verifierPanierVide() {
    if (getItems().length === 0) {
      // Cacher la grille items + sidebar
      const grid = document.querySelector(".grid.grid-cols-1.lg\\:grid-cols-12");
      if (grid) grid.style.display = "none";

      // Afficher l'état vide
      const emptyState = document.querySelector(".hidden.flex-col");
      if (emptyState) {
        emptyState.classList.remove("hidden");
        emptyState.classList.add("flex");
      }
    }
  }

  // ============================================
  // INIT: attacher sur tous les items
  // ============================================
  // Si on a un panier en storage, on remplace le contenu HTML
  const container = document.querySelector(".lg\\:col-span-8.space-y-md");
  const storedItems = loadCart();
  if (container && storedItems.length > 0) {
    container.innerHTML = "";
    storedItems.forEach((it) => container.appendChild(makeCartItemElement(it)));
  }
  updateBadgeCount(storedItems.reduce((sum, it) => sum + Number(it.qty || 0), 0));

  getItems().forEach(item => attacherEvenements(item));

  // ============================================
  // BOUTON CONFIRMER LA COMMANDE
  // ============================================
  const confirmBtn = document.querySelector("button.w-full.bg-primary-container");
  if (confirmBtn) {
    confirmBtn.addEventListener("click", () => {
      confirmBtn.innerHTML = `⏳ Commande en cours...`;
      confirmBtn.disabled  = true;
      setTimeout(() => {
        window.location.href = "confirme_commande.html";
      }, 1500);
    });
  }

  // ============================================
  // BOUTON "Voir le menu" (état vide)
  // ============================================
  const voirMenuBtn = document.querySelector(".hidden.flex-col button");
  if (voirMenuBtn) {
    voirMenuBtn.addEventListener("click", () => {
      window.location.href = "dashboard_clients.html";
    });
  }

  // ============================================
  // CALCUL INITIAL
  // ============================================
  recalculerTotal();

});