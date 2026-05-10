document.addEventListener("DOMContentLoaded", () => {
  const form = document.querySelector("form");
  if (!form) return;

  const emailInput = form.querySelector('input[type="email"]');
  const passwordInput = form.querySelector('input[type="password"]');
  const submitBtn = form.querySelector('button[type="submit"]');

  const info = document.createElement("p");
  info.className = "text-sm mt-3";
  form.appendChild(info);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = String(emailInput?.value || "").trim();
    const password = String(passwordInput?.value || "").trim();

    if (!email || !password) {
      info.className = "text-sm mt-3 text-red-600";
      info.textContent = "Email et mot de passe requis.";
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = "Connexion...";
    info.textContent = "";

    try {
      const data = await window.api.post("/auth/login", { email, password });
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      if (data.user.role === "admin") {
        window.location.href = "dashboard_admin.html";
      } else if (data.user.role === "restaurateur") {
        window.location.href = "dashboard_restaurateur.html";
      } else {
        window.location.href = "dashboard_clients.html";
      }
    } catch (error) {
      info.className = "text-sm mt-3 text-red-600";
      info.textContent = error.message || "Connexion impossible.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "Se connecter";
    }
  });
});