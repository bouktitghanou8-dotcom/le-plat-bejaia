import Link from "next/link";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { findUserById } from "@/lib/queries";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";

const CATEGORIES = ["Tout", "Kabyle", "Pizza", "Burger", "Oriental"];

export default async function ClientDashboard({ searchParams }) {
  const session = await getSession();
  if (!session || session.role !== "client") {
    redirect("/connexion?from=/dashboard");
  }
  const sp = await searchParams;
  const activeCat = (sp?.category || "").trim();

  const user = await findUserById(session.id);

  const restoFilters = ["r.is_active = 1"];
  const restoParams = [];
  if (activeCat && activeCat !== "Tout") {
    restoFilters.push("r.category = ?");
    restoParams.push(activeCat);
  }
  const restaurants = await query(
    `SELECT r.id, r.name, r.category, r.image_url, r.delivery_fee,
            COALESCE(AVG(rv.rating), 0) AS avg_rating
     FROM restaurants r
     LEFT JOIN reviews rv ON rv.restaurant_id = r.id
     WHERE ${restoFilters.join(" AND ")}
     GROUP BY r.id
     ORDER BY avg_rating DESC, r.created_at DESC
     LIMIT 12`,
    restoParams
  );

  const recentOrders = await query(
    `SELECT o.id, o.total_amount, o.status, o.created_at, r.name AS restaurant_name
     FROM orders o
     JOIN restaurants r ON r.id = o.restaurant_id
     WHERE o.client_id = ?
     ORDER BY o.created_at DESC
     LIMIT 3`,
    [session.id]
  );

  return (
    <main className="pt-24 pb-12 max-w-7xl mx-auto px-6">
      <header className="mb-lg text-center">
        <h1 className="font-headline-xl text-headline-xl text-on-background">
          Bonjour {user?.name?.split(" ")[0] || "et bienvenue"} !
        </h1>
        <p className="text-body-lg text-on-surface-variant mt-2">
          Découvrez les meilleures saveurs de Béjaïa livrées en un clin
          d&apos;oeil.
        </p>
      </header>

      {recentOrders.length > 0 && (
        <section className="mb-xl">
          <h2 className="font-headline-md text-headline-md mb-md">
            Vos dernières commandes
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-md">
            {recentOrders.map((o) => (
              <Link
                key={o.id}
                href={`/suivi/${o.id}`}
                className="bg-white rounded-xl p-md border border-surface-variant soft-shadow hover-shadow transition-all block"
              >
                <p className="font-label-bold">{o.restaurant_name}</p>
                <p className="text-label-sm text-on-surface-variant mt-xs">
                  Commande #{o.id} •{" "}
                  {new Date(o.created_at).toLocaleDateString("fr-FR")}
                </p>
                <div className="mt-sm flex items-center justify-between">
                  <OrderStatusBadge status={o.status} />
                  <span className="font-label-bold text-primary">
                    {Number(o.total_amount).toLocaleString()} DA
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="flex flex-wrap gap-sm mb-xl justify-center">
        {CATEGORIES.map((cat) => {
          const isActive =
            (cat === "Tout" && !activeCat) || activeCat === cat;
          const href =
            cat === "Tout" ? "/dashboard" : `/dashboard?category=${cat}`;
          return (
            <Link
              key={cat}
              href={href}
              className={
                isActive
                  ? "px-6 py-2 rounded-full bg-primary text-white font-label-bold transition-all shadow-md"
                  : "px-6 py-2 rounded-full bg-surface-container-highest text-on-surface-variant font-label-bold hover:bg-primary-container hover:text-on-primary-container transition-all"
              }
            >
              {cat}
            </Link>
          );
        })}
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
        {restaurants.length === 0 ? (
          <p className="col-span-full text-center text-on-surface-variant">
            Aucun restaurant pour cette catégorie.
          </p>
        ) : (
          restaurants.map((r) => (
            <Link
              key={r.id}
              href={`/restaurants/${r.id}`}
              className="bg-surface-container-lowest rounded-xl overflow-hidden soft-shadow hover-shadow transition-all group block"
            >
              <div className="h-48 relative overflow-hidden bg-surface-container-high flex items-center justify-center">
                {r.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={r.image_url}
                    alt={r.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <span
                    className="material-symbols-outlined text-primary"
                    style={{ fontSize: 56 }}
                  >
                    storefront
                  </span>
                )}
              </div>
              <div className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-headline-md text-headline-md text-on-background">
                    {r.name}
                  </h3>
                  <div className="flex items-center gap-1 bg-orange-50 text-orange-700 px-2 py-1 rounded-lg text-sm font-bold">
                    <span
                      className="material-symbols-outlined text-sm"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      star
                    </span>
                    <span>{Number(r.avg_rating || 0).toFixed(1)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-on-surface-variant text-sm">
                  <div className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">
                      schedule
                    </span>
                    <span>20-40 min</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">
                      delivery_dining
                    </span>
                    <span>
                      {Number(r.delivery_fee || 0) === 0
                        ? "Gratuit"
                        : `${Number(r.delivery_fee)} DA`}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))
        )}
      </section>
    </main>
  );
}
