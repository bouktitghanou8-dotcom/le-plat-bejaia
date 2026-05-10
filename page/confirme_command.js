document.addEventListener("DOMContentLoaded", () => {
  const paymentRadios = Array.from(
    document.querySelectorAll('input[type="radio"][name="payment"]')
  );

  const validateButton = Array.from(document.querySelectorAll("button")).find((btn) =>
    (btn.textContent || "").includes("Valider et payer")
  );

  const SUIVRE_COMMANDE_URL = "suiver_commande.html";
  const CART_KEY = "cartItems";

  // ============================================
  // Détection du mode de paiement
  // ============================================
  function isCashSelected() {
    const selected = document.querySelector('input[name="payment"]:checked');
    const label = selected?.closest("label");
    const title = label?.querySelector("div.font-label-bold")?.textContent || "";
    return title.includes("Espèces");
  }

  function updateButton() {
    if (!validateButton) return;
    if (isCashSelected()) {
      validateButton.textContent = "Confirmer la commande";
      validateButton.classList.remove("bg-primary-container");
      validateButton.classList.add("bg-green-500", "hover:bg-green-600");
    } else {
      validateButton.textContent = "Payer par carte";
      validateButton.classList.remove("bg-green-500", "hover:bg-green-600");
      validateButton.classList.add("bg-primary-container");
    }
  }

  // ============================================
  // Erreurs globales (mode de paiement non choisi, adresse vide…)
  // ============================================
  function showError(message) {
    const existing = document.querySelector(".payment-error");
    if (existing) existing.remove();

    const errorDiv = document.createElement("div");
    errorDiv.className =
      "payment-error bg-error-container text-error border border-error/20 p-4 rounded-xl mb-4 flex items-center gap-3 shadow-lg";
    errorDiv.innerHTML = `
      <span class="material-symbols-outlined text-error">error</span>
      <span>${message}</span>
      <button type="button" class="ml-auto text-error hover:bg-error/20 p-1 rounded-full transition-all">&times;</button>
    `;
    errorDiv.querySelector("button")?.addEventListener("click", () => errorDiv.remove());

    const paymentSection = document.querySelector("section");
    paymentSection?.parentNode?.insertBefore(errorDiv, paymentSection);
  }

  // ============================================
  // Vidage du panier après confirmation
  // ============================================
  function clearCart() {
    try {
      localStorage.removeItem(CART_KEY);
    } catch (_e) {
      /* no-op */
    }
  }

  // ============================================
  // Finalisation de la commande (cash ou carte)
  // ============================================
  function finaliserCommande() {
    clearCart();
    window.location.href = SUIVRE_COMMANDE_URL;
  }

  // ============================================
  // Validation des champs carte bancaire
  // ============================================
  function luhnCheck(numberStr) {
    const digits = numberStr.replace(/\D/g, "");
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0;
    let alt = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let n = parseInt(digits.charAt(i), 10);
      if (alt) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
      alt = !alt;
    }
    return sum % 10 === 0;
  }

  function validateCardNumber(value) {
    const digits = value.replace(/\D/g, "");
    if (!digits) return "Le numéro de carte est requis.";
    if (digits.length !== 16) return "Le numéro doit contenir 16 chiffres.";
    if (!luhnCheck(digits)) return "Numéro de carte invalide.";
    return "";
  }

  function validateCardName(value) {
    const trimmed = value.trim();
    if (!trimmed) return "Le nom du titulaire est requis.";
    if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' \-]+$/.test(trimmed))
      return "Le nom ne doit contenir que des lettres et des espaces.";
    if (trimmed.length < 2) return "Nom trop court.";
    return "";
  }

  function validateExpiry(value) {
    const v = value.trim();
    if (!v) return "La date d'expiration est requise.";
    const m = v.match(/^(\d{2})\s*\/\s*(\d{2})$/);
    if (!m) return "Format attendu : MM/AA.";
    const month = parseInt(m[1], 10);
    const year = parseInt(m[2], 10);
    if (isNaN(month) || month < 1 || month > 12)
      return "Mois invalide (01-12).";
    const now = new Date();
    const currentYear = now.getFullYear() % 100;
    const currentMonth = now.getMonth() + 1;
    if (year < currentYear || (year === currentYear && month < currentMonth))
      return "Cette carte est expirée.";
    return "";
  }

  function validateCvv(value) {
    const v = value.trim();
    if (!v) return "Le cryptogramme est requis.";
    if (!/^\d{3,4}$/.test(v)) return "Le CVV doit contenir 3 ou 4 chiffres.";
    return "";
  }

  function formatCardNumberInput(raw) {
    const digits = raw.replace(/\D/g, "").slice(0, 16);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  }

  function formatExpiryInput(raw) {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return digits.slice(0, 2) + "/" + digits.slice(2);
  }

  // ============================================
  // Construction du modal carte bancaire
  // ============================================
  let modalEl = null;

  function buildCardModal() {
    const overlay = document.createElement("div");
    overlay.className = "card-modal-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-labelledby", "card-modal-title");

    overlay.innerHTML = `
      <div class="card-modal-panel bg-surface-container-lowest rounded-xl shadow-2xl border border-surface-variant w-full max-w-lg p-lg">
        <div class="flex items-start justify-between mb-md">
          <div class="flex items-center gap-sm">
            <span class="material-symbols-outlined text-primary">credit_card</span>
            <h2 id="card-modal-title" class="font-headline-md text-headline-md text-on-surface">Paiement par carte</h2>
          </div>
          <button type="button" data-cc-close
                  class="text-on-surface-variant hover:bg-surface-container-low p-2 rounded-full transition-all"
                  aria-label="Fermer">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <p class="font-body-md text-on-surface-variant text-sm mb-md">
          Saisissez les coordonnées de votre carte CIB ou Edahabia. Aucune donnée bancaire n'est stockée.
        </p>

        <!-- Aperçu carte -->
        <div class="cc-preview mb-lg">
          <div class="flex items-start justify-between">
            <div class="cc-chip"></div>
            <div class="font-headline-md text-sm uppercase tracking-widest opacity-90">Le Plat Béjaïa</div>
          </div>
          <div class="mt-lg cc-number" data-cc-preview-number>0000 0000 0000 0000</div>
          <div class="flex justify-between items-end mt-md text-xs uppercase tracking-wider">
            <div>
              <div class="opacity-70 text-[10px]">Titulaire</div>
              <div class="font-label-bold" data-cc-preview-name>NOM TITULAIRE</div>
            </div>
            <div class="text-right">
              <div class="opacity-70 text-[10px]">Expire</div>
              <div class="font-label-bold" data-cc-preview-expiry>MM/AA</div>
            </div>
          </div>
        </div>

        <form data-cc-form class="space-y-md" novalidate>
          <div>
            <label for="cc-number" class="block font-label-bold text-label-bold text-on-surface-variant mb-1">
              Numéro de carte
            </label>
            <input id="cc-number" name="number" type="text" inputmode="numeric" autocomplete="cc-number"
                   maxlength="19" placeholder="0000 0000 0000 0000"
                   class="w-full bg-surface-container-low border border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md tracking-wider"/>
            <p class="cc-field-error" data-cc-error="number"></p>
          </div>

          <div>
            <label for="cc-name" class="block font-label-bold text-label-bold text-on-surface-variant mb-1">
              Nom du titulaire
            </label>
            <input id="cc-name" name="name" type="text" autocomplete="cc-name"
                   placeholder="Comme inscrit sur la carte"
                   class="w-full bg-surface-container-low border border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"/>
            <p class="cc-field-error" data-cc-error="name"></p>
          </div>

          <div class="grid grid-cols-2 gap-md">
            <div>
              <label for="cc-expiry" class="block font-label-bold text-label-bold text-on-surface-variant mb-1">
                Date d'expiration
              </label>
              <input id="cc-expiry" name="expiry" type="text" inputmode="numeric" autocomplete="cc-exp"
                     maxlength="5" placeholder="MM/AA"
                     class="w-full bg-surface-container-low border border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"/>
              <p class="cc-field-error" data-cc-error="expiry"></p>
            </div>
            <div>
              <label for="cc-cvv" class="block font-label-bold text-label-bold text-on-surface-variant mb-1">
                Cryptogramme (CVV)
              </label>
              <input id="cc-cvv" name="cvv" type="password" inputmode="numeric" autocomplete="cc-csc"
                     maxlength="4" placeholder="123"
                     class="w-full bg-surface-container-low border border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"/>
              <p class="cc-field-error" data-cc-error="cvv"></p>
            </div>
          </div>

          <div class="flex items-center gap-sm text-label-sm text-on-surface-variant pt-xs">
            <span class="material-symbols-outlined text-[18px]">lock</span>
            <span>Paiement simulé — aucune transaction réelle.</span>
          </div>

          <div class="flex flex-col-reverse sm:flex-row sm:justify-end gap-sm pt-md">
            <button type="button" data-cc-cancel
                    class="px-lg py-3 rounded-lg font-label-bold text-label-bold text-on-surface-variant border border-outline-variant hover:bg-surface-container-low transition-all">
              Annuler
            </button>
            <button type="submit" data-cc-submit disabled
                    class="px-lg py-3 rounded-lg font-label-bold text-label-bold text-white bg-primary-container hover:bg-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-sm">
              <span data-cc-submit-label>Confirmer le paiement</span>
            </button>
          </div>
        </form>
      </div>
    `;

    return overlay;
  }

  function setFieldError(modal, fieldName, message) {
    const input = modal.querySelector(`[name="${fieldName}"]`);
    const errEl = modal.querySelector(`[data-cc-error="${fieldName}"]`);
    if (!input || !errEl) return;
    if (message) {
      input.classList.add("cc-input-error");
      errEl.innerHTML = `<span class="material-symbols-outlined text-[14px]">error</span>${message}`;
    } else {
      input.classList.remove("cc-input-error");
      errEl.textContent = "";
    }
  }

  function getFormValues(modal) {
    return {
      number: modal.querySelector('[name="number"]').value,
      name: modal.querySelector('[name="name"]').value,
      expiry: modal.querySelector('[name="expiry"]').value,
      cvv: modal.querySelector('[name="cvv"]').value,
    };
  }

  function validateAll(values) {
    return {
      number: validateCardNumber(values.number),
      name: validateCardName(values.name),
      expiry: validateExpiry(values.expiry),
      cvv: validateCvv(values.cvv),
    };
  }

  function refreshSubmitState(modal) {
    const submitBtn = modal.querySelector("[data-cc-submit]");
    const errors = validateAll(getFormValues(modal));
    const allValid = Object.values(errors).every((e) => !e);
    submitBtn.disabled = !allValid;
  }

  function attachLiveFormatting(modal) {
    const numberInput = modal.querySelector('[name="number"]');
    const nameInput = modal.querySelector('[name="name"]');
    const expiryInput = modal.querySelector('[name="expiry"]');
    const cvvInput = modal.querySelector('[name="cvv"]');

    const previewNumber = modal.querySelector("[data-cc-preview-number]");
    const previewName = modal.querySelector("[data-cc-preview-name]");
    const previewExpiry = modal.querySelector("[data-cc-preview-expiry]");

    numberInput.addEventListener("input", () => {
      const formatted = formatCardNumberInput(numberInput.value);
      numberInput.value = formatted;
      previewNumber.textContent = formatted.padEnd(19, "·").slice(0, 19) || "0000 0000 0000 0000";
      // Effacer l'erreur pendant la saisie
      setFieldError(modal, "number", "");
      refreshSubmitState(modal);
    });

    nameInput.addEventListener("input", () => {
      previewName.textContent = nameInput.value.toUpperCase() || "NOM TITULAIRE";
      setFieldError(modal, "name", "");
      refreshSubmitState(modal);
    });

    expiryInput.addEventListener("input", () => {
      const formatted = formatExpiryInput(expiryInput.value);
      expiryInput.value = formatted;
      previewExpiry.textContent = formatted || "MM/AA";
      setFieldError(modal, "expiry", "");
      refreshSubmitState(modal);
    });

    cvvInput.addEventListener("input", () => {
      cvvInput.value = cvvInput.value.replace(/\D/g, "").slice(0, 4);
      setFieldError(modal, "cvv", "");
      refreshSubmitState(modal);
    });

    // Validation au blur (montre les erreurs uniquement après que l'utilisateur quitte le champ)
    numberInput.addEventListener("blur", () => {
      setFieldError(modal, "number", validateCardNumber(numberInput.value));
    });
    nameInput.addEventListener("blur", () => {
      setFieldError(modal, "name", validateCardName(nameInput.value));
    });
    expiryInput.addEventListener("blur", () => {
      setFieldError(modal, "expiry", validateExpiry(expiryInput.value));
    });
    cvvInput.addEventListener("blur", () => {
      setFieldError(modal, "cvv", validateCvv(cvvInput.value));
    });
  }

  function closeCardModal() {
    if (!modalEl) return;
    modalEl.classList.remove("is-open");
    document.removeEventListener("keydown", handleEscapeKey);
    setTimeout(() => {
      modalEl?.remove();
      modalEl = null;
      document.body.style.overflow = "";
    }, 220);
  }

  function handleEscapeKey(e) {
    if (e.key === "Escape") {
      closeCardModal();
    }
  }

  function openCardModal() {
    if (modalEl) return;
    modalEl = buildCardModal();
    document.body.appendChild(modalEl);
    document.body.style.overflow = "hidden";

    // Animation d'apparition
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        modalEl.classList.add("is-open");
      });
    });

    // Fermer en cliquant sur l'overlay (mais pas sur le panneau)
    modalEl.addEventListener("click", (e) => {
      if (e.target === modalEl) closeCardModal();
    });

    modalEl.querySelector("[data-cc-close]")?.addEventListener("click", closeCardModal);
    modalEl.querySelector("[data-cc-cancel]")?.addEventListener("click", closeCardModal);

    document.addEventListener("keydown", handleEscapeKey);

    attachLiveFormatting(modalEl);
    refreshSubmitState(modalEl);

    // Soumission du formulaire
    const form = modalEl.querySelector("[data-cc-form]");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const values = getFormValues(modalEl);
      const errors = validateAll(values);

      // Affiche toutes les erreurs en cas de soumission directe
      let hasError = false;
      Object.entries(errors).forEach(([field, msg]) => {
        setFieldError(modalEl, field, msg);
        if (msg) hasError = true;
      });
      if (hasError) return;

      // Simulation du paiement
      const submitBtn = modalEl.querySelector("[data-cc-submit]");
      const submitLabel = modalEl.querySelector("[data-cc-submit-label]");
      submitBtn.disabled = true;
      submitLabel.innerHTML = `<span class="cc-spinner"></span><span style="margin-left:8px;">Traitement…</span>`;

      // Verrouille les champs pendant le "traitement"
      modalEl.querySelectorAll("input").forEach((i) => (i.disabled = true));
      modalEl.querySelector("[data-cc-cancel]")?.setAttribute("disabled", "true");

      // Aucune donnée carte n'est envoyée nulle part — simulation locale uniquement.
      console.log("Paiement simulé validé");

      setTimeout(() => {
        closeCardModal();
        finaliserCommande();
      }, 900);
    });

    // Focus initial
    setTimeout(() => {
      modalEl?.querySelector('[name="number"]')?.focus();
    }, 250);
  }

  // ============================================
  // Bouton principal "Valider et payer"
  // ============================================
  function handleValidateClick(e) {
    e.preventDefault();

    const selected = document.querySelector('input[name="payment"]:checked');
    if (!selected) {
      showError("Veuillez sélectionner un mode de paiement");
      return;
    }

    const addressInput = document.querySelector(
      'input[placeholder*="Cité 1000"], input[placeholder*="Ihaddaden"]'
    );
    if (!addressInput || !addressInput.value.trim()) {
      showError("Veuillez saisir votre adresse de livraison");
      addressInput?.focus();
      return;
    }

    if (isCashSelected()) {
      // Espèces : pas de modal, on confirme directement (avec un petit feedback visuel)
      if (validateButton) {
        const originalText = validateButton.textContent;
        validateButton.disabled = true;
        validateButton.textContent = "Confirmation…";
        setTimeout(() => {
          finaliserCommande();
        }, 600);
      } else {
        finaliserCommande();
      }
    } else {
      // Carte bancaire : ouvre le modal
      openCardModal();
    }
  }

  paymentRadios.forEach((radio) => radio.addEventListener("change", updateButton));
  validateButton?.addEventListener("click", handleValidateClick);

  updateButton();
});
