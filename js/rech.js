document.addEventListener("DOMContentLoaded", () => {

  // 1. Lire le mot depuis l'URL  ex: recherche.html?q=burger
  const params = new URLSearchParams(window.location.search);
  const query = params.get("q") || "";

  // 2. Mettre le mot dans la barre de recherche
  const searchInput = document.querySelector('input[type="text"]');
  if (searchInput) {
    searchInput.value = query;
  }

  // 3. Mettre à jour le titre "Résultats pour ..."
  const titleEl = document.querySelector("h2");
  if (titleEl) {
    titleEl.textContent = `Résultats pour "${query}"`;
  }

  // 4. Filtrer les cartes selon le mot tapé
  const cards = document.querySelectorAll("section .group, section .bg-white.rounded-xl");
  let found = 0;

  cards.forEach(card => {
    const name = card.querySelector("h3")?.textContent.toLowerCase() || "";
    const desc = card.querySelector("p")?.textContent.toLowerCase() || "";
    const category = card.getAttribute("data-category")?.toLowerCase() || "";

    const match =
      name.includes(query.toLowerCase()) ||
      desc.includes(query.toLowerCase()) ||
      category.includes(query.toLowerCase());

    if (match || query === "") {
      card.style.display = "block";
      found++;
    } else {
      card.style.display = "none";
    }
  });

  // 5. Mettre à jour le compteur "12 restaurants trouvés"
  const countEl = document.querySelector("p.font-body-md.text-on-surface-variant");
  if (countEl) {
    countEl.textContent = `${found} restaurant${found > 1 ? "s" : ""} trouvé${found > 1 ? "s" : ""} à Béjaïa`;
  }

  // 6. Afficher message si aucun résultat
  const grid = document.querySelector("section .grid");
  if (grid && found === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:64px 0;">
        <span class="material-symbols-outlined" style="font-size:64px; color:#e2bfb0; display:block; margin-bottom:16px;">search_off</span>
        <h3 style="font-size:24px; font-weight:700; color:#261812; margin-bottom:8px;">Aucun résultat trouvé</h3>
        <p style="color:#5a4136; font-size:16px;">Aucun restaurant ne correspond à "<strong>${query}</strong>"</p>
        <button onclick="window.location.href='../index.html'" style="
          margin-top:24px; background:#a04100; color:white;
          border:none; border-radius:9999px; padding:12px 32px;
          font-weight:700; font-size:14px; cursor:pointer;
        ">Retour à l'accueil</button>
      </div>
    `;
  }

  // 7. Nouvelle recherche depuis cette page
  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const newQuery = searchInput.value.trim();
        if (newQuery !== "") {
          window.location.href = "recherche.html?q=" + encodeURIComponent(newQuery);
        }
      }
    });
  }

});