import Link from "next/link";
import { query } from "@/lib/db";

function buildHref({ q, category }) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (category) params.set("category", category);
  const s = params.toString();
  return s ? `/recherche?${s}` : "/recherche";
}

function getInitial(name) {
  return (name || "?").trim().charAt(0).toUpperCase();
}

export default async function RecherchePage({ searchParams }) {
  const sp = await searchParams;
  const q = (sp?.q || "").trim();
  const category = (sp?.category || "").trim();

  const params = [];
  const filters = ["r.is_active = 1"];
  if (q) {
    filters.push("(r.name LIKE ? OR r.description LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  if (category) {
    filters.push("r.category = ?");
    params.push(category);
  }

  const sql = `
    SELECT r.id, r.name, r.category, r.description, r.image_url, r.delivery_fee,
           COALESCE(AVG(rv.rating), 0) AS avg_rating,
           COUNT(DISTINCT rv.id) AS review_count
    FROM restaurants r
    LEFT JOIN reviews rv ON rv.restaurant_id = r.id
    WHERE ${filters.join(" AND ")}
    GROUP BY r.id
    ORDER BY avg_rating DESC, r.created_at DESC
  `;
  const restaurants = await query(sql, params);

  const categoriesRows = await query(
    `SELECT category, COUNT(*) AS count
     FROM restaurants
     WHERE is_active = 1 AND category IS NOT NULL AND category <> ''
     GROUP BY category
     ORDER BY count DESC, category ASC`
  );

  const hasFilters = q !== "" || category !== "";

  return (
    <main className="pt-24 pb-12 max-w-7xl mx-auto px-6">
      <div className="mb-xl text-center">
        <p className="text-label-sm uppercase tracking-widest text-primary mb-xs font-label-bold">
          Explorer
        </p>
        <h1 className="font-headline-xl text-headline-xl text-on-surface">
          Les saveurs de Béjaïa
        </h1>
        <p className="text-body-lg text-on-surface-variant mt-xs max-w-2xl mx-auto">
          Pizzeria, cuisine kabyle, fruits de mer, fast food… explorez les
          restaurants de la ville.
        </p>
      </div>

      <form className="max-w-2xl mx-auto mb-md">
        <div className="relative">
          <span
            className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-primary"
            style={{ fontSize: 22 }}
          >
            search
          </span>
          <input
            name="q"
            defaultValue={q}
            type="search"
            placeholder="Rechercher un restaurant ou une cuisine…"
            className="w-full pl-12 pr-32 py-4 rounded-xl border border-outline-variant bg-surface-container-lowest shadow-md focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
          />
          {category && <input type="hidden" name="category" value={category} />}
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 px-md py-2 bg-primary-container text-white rounded-lg font-label-bold hover:bg-primary transition-all active:scale-95"
          >
            Rechercher
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-center gap-sm mb-xl">
        <Link
          href={buildHref({ q })}
          className={`inline-flex items-center gap-xs px-md py-2 rounded-full border font-label-bold text-label-sm transition-all ${
            !category
              ? "bg-primary-container text-white border-primary-container shadow-md"
              : "bg-surface-container-lowest border-outline-variant text-on-surface hover:border-primary"
          }`}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
            apps
          </span>
          Tous
        </Link>
        {categoriesRows.map((c) => {
          const active = category === c.category;
          return (
            <Link
              key={c.category}
              href={buildHref({ q, category: c.category })}
              className={`inline-flex items-center gap-xs px-md py-2 rounded-full border font-label-bold text-label-sm transition-all ${
                active
                  ? "bg-primary-container text-white border-primary-container shadow-md"
                  : "bg-surface-container-lowest border-outline-variant text-on-surface hover:border-primary"
              }`}
            >
              {c.category}
              <span
                className={`text-label-sm font-label-bold ${
                  active ? "opacity-80" : "text-on-surface-variant"
                }`}
              >
                {c.count}
              </span>
            </Link>
          );
        })}
      </div>

      <section>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-sm mb-md">
          <div>
            <h2 className="font-headline-lg text-headline-lg text-on-surface">
              {q
                ? `Résultats pour "${q}"`
                : category
                ? category
                : "Tous les restaurants"}
            </h2>
            <p className="text-body-md text-on-surface-variant">
              {restaurants.length} restaurant
              {restaurants.length > 1 ? "s" : ""}
              {q || category ? " correspondant" : " à Béjaïa"}
              {restaurants.length > 1 && (q || category) ? "s" : ""}
            </p>
          </div>
          {hasFilters && (
            <Link
              href="/recherche"
              className="inline-flex items-center gap-xs text-error font-label-bold hover:underline"
            >
              <span
                className="material-symbols-outlined"
                style={{ fontSize: 18 }}
              >
                close
              </span>
              Effacer les filtres
            </Link>
          )}
        </div>

        {restaurants.length === 0 ? (
          <div className="bg-surface-container-lowest border border-surface-variant rounded-xl shadow-md p-xl text-center">
            <div className="w-24 h-24 mx-auto rounded-full bg-primary-container/10 flex items-center justify-center mb-md">
              <span
                className="material-symbols-outlined text-primary-container"
                style={{ fontSize: 48 }}
              >
                search_off
              </span>
            </div>
            <h3 className="font-headline-md text-headline-md">
              Aucun résultat trouvé
            </h3>
            <p className="text-body-md text-on-surface-variant mt-xs max-w-md mx-auto">
              {q
                ? `Aucun restaurant ne correspond à "${q}"${
                    category ? ` dans la catégorie ${category}` : ""
                  }.`
                : "Essayez de modifier vos filtres ou explorez toutes les catégories."}
            </p>
            <div className="mt-lg flex flex-wrap items-center justify-center gap-sm">
              <Link
                href="/recherche"
                className="inline-flex items-center gap-sm px-lg py-md bg-primary-container text-white rounded-xl font-label-bold hover:bg-primary transition-all active:scale-95 shadow-md"
              >
                <span className="material-symbols-outlined">refresh</span>
                Réinitialiser
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-sm px-lg py-md border border-outline-variant rounded-xl font-label-bold hover:bg-surface-container-low transition-colors"
              >
                Retour à l&apos;accueil
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
            {restaurants.map((r) => {
              const rating = Number(r.avg_rating || 0);
              const reviewCount = Number(r.review_count || 0);
              const isFreeDelivery = Number(r.delivery_fee || 0) === 0;
              return (
                <Link
                  key={r.id}
                  href={`/restaurants/${r.id}`}
                  className="group bg-surface-container-lowest rounded-xl overflow-hidden border border-surface-variant hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  <div className="relative h-48 overflow-hidden">
                    {r.image_url ? (
                      <img
                        src={r.image_url}
                        alt={r.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex items-center justify-center text-white font-headline-xl text-headline-xl"
                        style={{
                          background:
                            "linear-gradient(135deg, #a04100 0%, #ff6b00 50%, #ffb693 100%)",
                        }}
                      >
                        <span className="drop-shadow-lg opacity-90">
                          {getInitial(r.name)}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                    {reviewCount > 0 && (
                      <div className="absolute top-3 left-3 inline-flex items-center gap-xs px-md py-1 rounded-full bg-surface-container-lowest/95 backdrop-blur-sm shadow-md">
                        <span
                          className="material-symbols-outlined text-yellow-500"
                          style={{
                            fontSize: 16,
                            fontVariationSettings: "'FILL' 1",
                          }}
                        >
                          star
                        </span>
                        <span className="font-label-bold text-label-sm">
                          {rating.toFixed(1)}
                        </span>
                        <span className="text-label-sm text-on-surface-variant">
                          ({reviewCount})
                        </span>
                      </div>
                    )}

                    {isFreeDelivery && (
                      <div className="absolute top-3 right-3 inline-flex items-center gap-xs px-md py-1 rounded-full bg-green-100/95 backdrop-blur-sm shadow-md">
                        <span
                          className="material-symbols-outlined text-green-700"
                          style={{ fontSize: 16 }}
                        >
                          delivery_dining
                        </span>
                        <span className="font-label-bold text-label-sm text-green-800">
                          Livraison offerte
                        </span>
                      </div>
                    )}

                    <div className="absolute bottom-3 left-3 right-3 text-white">
                      <p className="text-label-sm font-label-bold opacity-90 drop-shadow">
                        {r.category}
                      </p>
                      <h3 className="font-headline-md text-headline-md drop-shadow-lg">
                        {r.name}
                      </h3>
                    </div>
                  </div>

                  <div className="p-md">
                    <p className="text-body-md text-on-surface-variant line-clamp-2 min-h-[3rem]">
                      {r.description || `Cuisine ${r.category} à Béjaïa.`}
                    </p>
                    <div className="flex items-center justify-between mt-md pt-md border-t border-surface-variant">
                      <span className="text-label-sm text-on-surface-variant inline-flex items-center gap-xs">
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 16 }}
                        >
                          schedule
                        </span>
                        20-40 min
                      </span>
                      <span className="inline-flex items-center gap-xs text-label-sm font-label-bold text-on-surface-variant">
                        <span
                          className="material-symbols-outlined"
                          style={{ fontSize: 16 }}
                        >
                          delivery_dining
                        </span>
                        {isFreeDelivery
                          ? "Gratuit"
                          : `${Number(r.delivery_fee)} DA`}
                      </span>
                    </div>
                    <div className="mt-md inline-flex items-center gap-xs text-primary font-label-bold group-hover:gap-sm transition-all">
                      Voir le menu
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 18 }}
                      >
                        arrow_forward
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
