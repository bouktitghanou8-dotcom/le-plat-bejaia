import Link from "next/link";
import { query, queryOne } from "@/lib/db";
import MenuList from "./MenuList";

function StarBar({ value, size = 20 }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <div className="inline-flex items-center" aria-label={`Note ${v} sur 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className="material-symbols-outlined"
          style={{
            fontVariationSettings: v >= n - 0.25 ? "'FILL' 1" : "'FILL' 0",
            color: v >= n - 0.25 ? "#f59e0b" : "#d1d5db",
            fontSize: size,
            lineHeight: 1,
          }}
        >
          star
        </span>
      ))}
    </div>
  );
}

function formatDateFr(d) {
  try {
    return new Date(d).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return "";
  }
}

export default async function RestaurantDetailPage({ params }) {
  const { id } = await params;
  const rid = Number(id);
  const validId = Number.isInteger(rid) && rid > 0;

  const restaurant = validId
    ? await queryOne(
        "SELECT * FROM restaurants WHERE id = ? AND is_active = 1",
        [rid]
      )
    : null;

  if (!restaurant) {
    return (
      <main className="pt-24 pb-12 max-w-3xl mx-auto px-6 text-center">
        <h1 className="font-headline-lg text-headline-lg mb-md">
          Restaurant introuvable
        </h1>
        <Link href="/recherche" className="text-primary underline">
          Voir tous les restaurants
        </Link>
      </main>
    );
  }

  const menu = await query(
    "SELECT id, restaurant_id, name, description, price, category, image_url, is_available FROM menu_items WHERE restaurant_id = ? ORDER BY id DESC",
    [rid]
  );

  const reviews = await query(
    `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS client_name
       FROM reviews r
       JOIN users u ON u.id = r.client_id
      WHERE r.restaurant_id = ?
      ORDER BY r.created_at DESC
      LIMIT 15`,
    [rid]
  );
  const stats = await queryOne(
    "SELECT COUNT(*) AS cnt, COALESCE(AVG(rating), 0) AS avg FROM reviews WHERE restaurant_id = ?",
    [rid]
  );
  const avg = Number(stats?.avg || 0);
  const count = Number(stats?.cnt || 0);

  return (
    <main className="pt-24 pb-12 max-w-7xl mx-auto px-6">
      <header className="mb-xl bg-white rounded-xl shadow-md border border-surface-variant overflow-hidden">
        <div className="h-48 bg-primary-container/20 relative">
          {restaurant.image_url ? (
            <img
              src={restaurant.image_url}
              alt={restaurant.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span
                className="material-symbols-outlined text-primary"
                style={{ fontSize: 80 }}
              >
                storefront
              </span>
            </div>
          )}
        </div>
        <div className="p-lg">
          <h1 className="font-headline-xl text-headline-xl mb-sm">
            {restaurant.name}
          </h1>
          <div className="flex flex-wrap items-center gap-md text-body-lg text-on-surface-variant mb-md">
            <span>{restaurant.category}</span>
            <span aria-hidden>•</span>
            <span>
              Livraison{" "}
              {Number(restaurant.delivery_fee) === 0
                ? "gratuite"
                : `${Number(restaurant.delivery_fee)} DA`}
            </span>
            <span aria-hidden>•</span>
            {count > 0 ? (
              <span className="inline-flex items-center gap-1">
                <StarBar value={avg} size={18} />
                <span className="font-label-bold text-on-surface ml-1">
                  {avg.toFixed(1)}
                </span>
                <span className="text-sm">
                  ({count} avis{count > 1 ? "" : ""})
                </span>
              </span>
            ) : (
              <span className="text-sm">Aucun avis pour l'instant</span>
            )}
          </div>
          {restaurant.description && (
            <p className="text-body-md text-on-surface-variant">
              {restaurant.description}
            </p>
          )}
          <div className="mt-md">
            <Link
              href={`/avis/${restaurant.id}`}
              className="text-primary font-label-bold hover:underline"
            >
              Laisser un avis →
            </Link>
          </div>
        </div>
      </header>

      <MenuList items={menu} restaurantId={restaurant.id} />

      <section className="mt-xl">
        <div className="flex flex-wrap items-end justify-between gap-md mb-lg">
          <div>
            <h2 className="font-headline-lg text-headline-lg">
              Avis des clients
            </h2>
            {count > 0 && (
              <div className="flex items-center gap-2 mt-xs">
                <StarBar value={avg} size={22} />
                <span className="font-label-bold text-on-surface">
                  {avg.toFixed(1)} / 5
                </span>
                <span className="text-on-surface-variant text-sm">
                  · {count} avis
                </span>
              </div>
            )}
          </div>
          <Link
            href={`/avis/${restaurant.id}`}
            className="bg-primary-container hover:bg-primary text-white px-lg py-md rounded-xl font-label-bold transition-colors"
          >
            Laisser un avis
          </Link>
        </div>

        {count === 0 ? (
          <div className="bg-white rounded-xl border border-surface-variant p-xl text-center">
            <span
              className="material-symbols-outlined text-outline-variant"
              style={{ fontSize: 56 }}
            >
              rate_review
            </span>
            <p className="text-on-surface-variant mt-md">
              Aucun avis pour le moment. Soyez le premier à donner votre avis !
            </p>
            <Link
              href={`/avis/${restaurant.id}`}
              className="inline-block mt-md text-primary font-label-bold hover:underline"
            >
              Laisser un avis →
            </Link>
          </div>
        ) : (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-md">
            {reviews.map((r) => (
              <li
                key={r.id}
                className="bg-white rounded-xl border border-surface-variant p-lg shadow-sm"
              >
                <div className="flex items-center justify-between mb-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-primary-container/30 flex items-center justify-center">
                      <span className="font-label-bold text-primary text-sm">
                        {(r.client_name || "?").charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-label-bold text-on-surface">
                        {r.client_name || "Client"}
                      </p>
                      <p className="text-xs text-on-surface-variant">
                        {formatDateFr(r.created_at)}
                      </p>
                    </div>
                  </div>
                  <StarBar value={Number(r.rating) || 0} size={18} />
                </div>
                {r.comment ? (
                  <p className="text-body-md text-on-surface mt-sm whitespace-pre-line">
                    {r.comment}
                  </p>
                ) : (
                  <p className="text-body-md text-on-surface-variant italic mt-sm">
                    Pas de commentaire.
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
