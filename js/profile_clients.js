document.addEventListener("DOMContentLoaded", () => {
  // Page protégée
  const userRaw = localStorage.getItem("user");
  if (!userRaw) {
    window.location.href = "connexion.html";
    return;
  }

  function safeParse(json) {
    try {
      return JSON.parse(json);
    } catch {
      return null;
    }
  }

  const user = safeParse(userRaw) || { name: "Utilisateur" };

  function normalizeText(s) {
    return String(s || "").replace(/\s+/g, " ").trim();
  }

  function getInputsInPersonalForm() {
    const section = document.getElementById("profile-info");
    const form = section?.querySelector("form");
    if (!form) return null;

    const nameInput = form.querySelector('input[type="text"]');
    const phoneInput = form.querySelector('input[type="tel"]');
    const emailInput = form.querySelector('input[type="email"]');

    return { form, nameInput, phoneInput, emailInput };
  }

  // Hydrate infos
  const personal = getInputsInPersonalForm();
  if (personal) {
    if (personal.nameInput && user.name) personal.nameInput.value = user.name;
    if (personal.phoneInput && user.phone) personal.phoneInput.value = user.phone;
    if (personal.emailInput && user.email) personal.emailInput.value = user.email;

    personal.form.addEventListener("submit", (e) => {
      e.preventDefault();

      const nextUser = {
        ...user,
        name: normalizeText(personal.nameInput?.value),
        phone: normalizeText(personal.phoneInput?.value),
        email: normalizeText(personal.emailInput?.value),
      };

      if (!nextUser.name || !nextUser.email) {
        alert("Veuillez remplir au moins le nom et l'email.");
        return;
      }

      localStorage.setItem("user", JSON.stringify(nextUser));
      alert("Profil mis à jour.");
    });
  }

  // Sécurité (changement mot de passe demo)
  const securitySection = document.getElementById("profile-security");
  const securityForm = securitySection?.querySelector("form");
  if (securityForm) {
    const inputs = securityForm.querySelectorAll('input[type="password"]');
    const currentInput = inputs[0];
    const newInput = inputs[1];
    const confirmInput = inputs[2];

    securityForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const newPwd = String(newInput?.value || "");
      const confirmPwd = String(confirmInput?.value || "");

      if (newPwd.length < 6) {
        alert("Le nouveau mot de passe doit contenir au moins 6 caractères.");
        return;
      }
      if (newPwd !== confirmPwd) {
        alert("La confirmation du mot de passe ne correspond pas.");
        return;
      }

      // Stockage simple (démo front-only)
      localStorage.setItem("userPassword", newPwd);
      if (currentInput) currentInput.value = "";
      if (newInput) newInput.value = "";
      if (confirmInput) confirmInput.value = "";
      alert("Mot de passe mis à jour.");
    });
  }

  // Sidebar navigation → scroll
  const sidebar = document.querySelector("aside");
  const sidebarButtons = Array.from(sidebar?.querySelectorAll("button") || []);

  const sectionByLabel = {
    "Informations personnelles": "profile-info",
    "Adresses de livraison": "profile-addresses",
    "Notifications": "profile-notifications",
    "Moyens de paiement": "profile-payments",
  };

  function setActive(btn) {
    sidebarButtons.forEach((b) => {
      b.classList.remove("bg-orange-50", "text-orange-600", "border-r-4", "border-orange-600", "font-bold");
      b.classList.add("text-on-surface-variant");
    });

    btn.classList.add("bg-orange-50", "text-orange-600", "border-r-4", "border-orange-600", "font-bold");
    btn.classList.remove("text-on-surface-variant");
  }

  sidebarButtons.forEach((btn) => {
    const label = normalizeText(btn.textContent);

    // Logout
    if (label === "Se déconnecter") {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        localStorage.removeItem("user");
        window.location.href = "connexion.html";
      });
      return;
    }

    const sectionId = sectionByLabel[label];
    if (!sectionId) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const section = document.getElementById(sectionId);
      if (!section) return;
      setActive(btn);
      section.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // Danger zone - supprimer compte
  const dangerSection = document.getElementById("profile-danger");
  const deleteBtn = Array.from(dangerSection?.querySelectorAll("button") || []).find((b) =>
    normalizeText(b.textContent).includes("Supprimer mon compte")
  );
  if (deleteBtn) {
    deleteBtn.addEventListener("click", (e) => {
      e.preventDefault();
      const ok = window.confirm("Confirmer la suppression du compte ? (irréversible)");
      if (!ok) return;

      localStorage.removeItem("user");
      localStorage.removeItem("userPassword");
      localStorage.removeItem("cartItems");
      localStorage.removeItem("selectedRestaurant");

      window.location.href = "connexion.html";
    });
  }

  // Bouton edit avatar (démo)
  const avatarEditBtn = document.querySelector("#profile-info button span[data-icon='edit']")?.closest("button");
  if (avatarEditBtn) {
    avatarEditBtn.addEventListener("click", (e) => {
      e.preventDefault();
      alert("Modification de photo: fonctionnalité à venir.");
    });
  }
});

