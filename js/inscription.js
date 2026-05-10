document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("form");
  if (!form) return;

  const nameInput = form.querySelector('input[type="text"]');
  const phoneInput = form.querySelector('input[type="tel"]');
  const emailInput = form.querySelector('input[type="email"]');
  const pwdInputs = form.querySelectorAll('input[type="password"]');
  const passwordInput = pwdInputs[0];
  const confirmInput = pwdInputs[1];
  const submitBtn = form.querySelector('button[type="submit"]');

  const info = document.createElement("p");
  info.className = "text-sm mt-2";
  form.appendChild(info);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = String(nameInput?.value || "").trim();
    const phone = String(phoneInput?.value || "").trim();
    const email = String(emailInput?.value || "").trim();
    const password = String(passwordInput?.value || "").trim();
    const confirm = String(confirmInput?.value || "").trim();

    if (!name || !email || !password) {
      info.className = "text-sm mt-2 text-red-600";
      info.textContent = "Nom, email et mot de passe sont obligatoires.";
      return;
    }
    if (password.length < 6) {
      info.className = "text-sm mt-2 text-red-600";
      info.textContent = "Mot de passe minimum 6 caractères.";
      return;
    }
    if (password !== confirm) {
      info.className = "text-sm mt-2 text-red-600";
      info.textContent = "La confirmation du mot de passe est incorrecte.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Création...";
    info.textContent = "";

    try {
      const data = await window.api.post("/auth/register", { name, phone, email, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.location.href = "dashboard_clients.html";
    } catch (error) {
      info.className = "text-sm mt-2 text-red-600";
      info.textContent = error.message || "Inscription impossible.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Créer mon compte";
    }
  });
});
