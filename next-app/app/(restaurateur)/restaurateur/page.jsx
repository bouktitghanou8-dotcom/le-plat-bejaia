import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import CreateMenuItemForm from "./_components/CreateMenuItemForm";
import MenuItemsList from "./_components/MenuItemsList";
import RestaurantOrdersTable from "./_components/RestaurantOrdersTable";

function fmtMoney(n) {
  return Number(n || 0).toLocaleString("fr-FR");
}

function formatJoinDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });
}

export default async function RestaurateurDashboard() {
  const session = await getSession();
  if (!session || session.role !== "restaurateur") {
    redirect("/connexion?from=/restaurateur");
  }
  const restaurantId = Number(session.restaurantId || 0);

  const restaurant = restaurantId
    ? await queryOne("SELECT * FROM restaurants WHERE id = ?", [restaurantId])
    : null;

  const menuItems = restaurantId
    ? await query(
        "SELECT id, restaurant_id, name, description, price, category, image_url, is_available, created_at FROM menu_items WHERE restaurant_id = ? ORDER BY created_at DESC",
        [restaurantId]
      )
    : [];

  const orders = restaurantId
    ? await query(
        `SELECT o.id, o.total_amount, o.status, o.delivery_address, o.payment_method, o.created_at,
                u.name AS client_name, u.phone AS client_phone
         FROM orders o
         JOIN users u ON u.id = o.client_id
         WHERE o.restaurant_id = ?
         ORDER BY o.created_at DESC`,
        [restaurantId]
      )
    : [];

  const stats = restaurantId
    ? await queryOne(
        `SELECT
          COALESCE(SUM(CASE WHEN status <> 'cancelled' THEN total_amount ELSE 0 END), 0) AS revenue_total,
          COALESCE(SUM(CASE WHEN status <> 'cancelled' AND created_at >= DATE_FORMAT(NOW(), '%Y-%m-01') THEN total_amount ELSE 0 END), 0) AS revenue_month,
          COALESCE(SUM(CASE WHEN status <> 'cancelled' AND DATE(created_at) = CURDATE() THEN total_amount ELSE 0 END), 0) AS revenue_today,
          COUNT(*) AS orders_total,
          SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS orders_pending,
          SUM(CASE WHEN status IN ('confirmed', 'preparing', 'on_the_way') THEN 1 ELSE 0 END) AS orders_in_progress,
          SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS orders_delivered,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS orders_cancelled,
          COUNT(DISTINCT client_id) AS unique_clients,
          COALESCE(AVG(CASE WHEN status <> 'cancelled' THEN total_amount END), 0) AS avg_basket
         FROM orders WHERE restaurant_id = ?`,
        [restaurantId]
      )
    : null;

  const reviewsAgg = restaurantId
    ? await queryOne(
        "SELECT COUNT(*) AS count, COALESCE(AVG(rating), 0) AS avg_rating FROM reviews WHERE restaurant_id = ?",
        [restaurantId]
      )
    : null;

  const availableItems = menuItems.filter((m) => m.is_available).length;
  const ordersInProgress = stats ? Number(stats.orders_in_progress || 0) + Number(stats.orders_pending || 0) : 0;

  if (!restaurant) {
    return (
      <main className="pt-24 pb-12 max-w-3xl mx-auto px-6">
        <p className="text-label-sm uppercase tracking-widest text-primary mb-xs font-label-bold">
          Tableau de bord
        </p>
        <h1 className="font-headline-xl text-headline-xl mb-lg">
          Dashboard Restaurateur
        </h1>
        <div className="bg-surface-container-lowest rounded-xl shadow-md border border-surface-variant p-xl text-center">
          <div className="w-20 h-20 mx-auto rounded-full bg-error-container flex items-center justify-center">
            <span className="material-symbols-outlined text-error" style={{ fontSize: 48 }}>
              link_off
            </span>
          </div>
          <p className="font-headline-md text-headline-md text-on-surface mt-md">
            Aucun restaurant lié à ce compte
          </p>
          <p className="text-body-md text-on-surface-variant mt-xs">
            Demandez à un administrateur de vous lier à un restaurant pour
            accéder à votre tableau de bord.
          </p>
        </div>
      </main>
    );
  }

  const avgRating = Number(reviewsAgg?.avg_rating || 0);
  const reviewsCount = Number(reviewsAgg?.count || 0);

  return (
    <main className="pt-24 pb-12 max-w-6xl mx-auto px-6 space-y-6">
      <div>
        <p className="text-label-sm uppercase tracking-widest text-primary mb-xs font-label-bold">
          Tableau de bord
        </p>
        <h1 className="font-headline-xl text-headline-xl">
          Bonjour, {restaurant.name}
        </h1>
        <p className="text-body-lg text-on-surface-variant mt-xs">
          Vue d&apos;ensemble de votre activité.
        </p>
      </div>

      <section aria-label="Statistiques">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
          <article className="relative bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 -mr-8 -mt-8 rounded-full bg-primary-container/10" />
            <div className="relative">
              <div className="flex items-center gap-sm text-on-surface-variant text-label-sm">
                <span className="material-symbols-outlined text-primary-container" style={{ fontSize: 20 }}>
                  payments
                </span>
                Recettes totales
              </div>
              <p className="font-headline-lg text-headline-lg text-primary mt-xs leading-none">
                {fmtMoney(stats?.revenue_total)}
                <span className="text-label-bold text-on-surface-variant ml-xs">DA</span>
              </p>
              <p className="text-label-sm text-on-surface-variant mt-sm">
                Hors commandes annulées
              </p>
            </div>
          </article>

          <article className="relative bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 -mr-8 -mt-8 rounded-full bg-tertiary-container/30" />
            <div className="relative">
              <div className="flex items-center gap-sm text-on-surface-variant text-label-sm">
                <span className="material-symbols-outlined text-tertiary" style={{ fontSize: 20 }}>
                  receipt_long
                </span>
                Commandes
              </div>
              <p className="font-headline-lg text-headline-lg text-on-surface mt-xs leading-none">
                {fmtMoney(stats?.orders_total)}
              </p>
              <p className="text-label-sm text-on-surface-variant mt-sm">
                {fmtMoney(stats?.orders_delivered)} livrées
              </p>
            </div>
          </article>

          <article className="relative bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 -mr-8 -mt-8 rounded-full bg-primary-fixed/40" />
            <div className="relative">
              <div className="flex items-center gap-sm text-on-surface-variant text-label-sm">
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
                  group
                </span>
                Clients uniques
              </div>
              <p className="font-headline-lg text-headline-lg text-on-surface mt-xs leading-none">
                {fmtMoney(stats?.unique_clients)}
              </p>
              <p className="text-label-sm text-on-surface-variant mt-sm">
                Panier moyen {fmtMoney(Math.round(Number(stats?.avg_basket || 0)))} DA
              </p>
            </div>
          </article>

          <article className="relative bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 -mr-8 -mt-8 rounded-full bg-secondary-fixed/50" />
            <div className="relative">
              <div className="flex items-center gap-sm text-on-surface-variant text-label-sm">
                <span className="material-symbols-outlined text-secondary" style={{ fontSize: 20 }}>
                  pending_actions
                </span>
                À traiter
              </div>
              <p className="font-headline-lg text-headline-lg text-on-surface mt-xs leading-none">
                {fmtMoney(ordersInProgress)}
              </p>
              <p className="text-label-sm text-on-surface-variant mt-sm">
                Commandes en cours
              </p>
            </div>
          </article>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-md mt-md">
          <div className="bg-surface-container-lowest rounded-xl border border-surface-variant px-md py-sm">
            <p className="text-label-sm text-on-surface-variant flex items-center gap-xs">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>today</span>
              Aujourd&apos;hui
            </p>
            <p className="font-headline-md text-headline-md text-primary mt-xs">
              {fmtMoney(stats?.revenue_today)} DA
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl border border-surface-variant px-md py-sm">
            <p className="text-label-sm text-on-surface-variant flex items-center gap-xs">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>calendar_month</span>
              Ce mois-ci
            </p>
            <p className="font-headline-md text-headline-md text-primary mt-xs">
              {fmtMoney(stats?.revenue_month)} DA
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl border border-surface-variant px-md py-sm">
            <p className="text-label-sm text-on-surface-variant flex items-center gap-xs">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>restaurant_menu</span>
              Plats au menu
            </p>
            <p className="font-headline-md text-headline-md mt-xs">
              {menuItems.length}
              <span className="text-label-sm text-on-surface-variant font-label-bold ml-xs">
                ({availableItems} actifs)
              </span>
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl border border-surface-variant px-md py-sm">
            <p className="text-label-sm text-on-surface-variant flex items-center gap-xs">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>star</span>
              Note moyenne
            </p>
            <p className="font-headline-md text-headline-md mt-xs">
              {reviewsCount > 0 ? avgRating.toFixed(1) : "—"}
              <span className="text-label-sm text-on-surface-variant font-label-bold ml-xs">
                ({reviewsCount} avis)
              </span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-md mt-md">
          <div className="rounded-xl bg-primary-fixed/40 border border-primary-container/20 px-md py-sm">
            <p className="text-label-sm text-on-primary-fixed-variant font-label-bold flex items-center gap-xs">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>schedule</span>
              En attente
            </p>
            <p className="font-headline-md text-headline-md text-on-primary-fixed mt-xs">
              {fmtMoney(stats?.orders_pending)}
            </p>
          </div>
          <div className="rounded-xl bg-green-50 border border-green-200 px-md py-sm">
            <p className="text-label-sm text-green-800 font-label-bold flex items-center gap-xs">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>check_circle</span>
              Livrées
            </p>
            <p className="font-headline-md text-headline-md text-green-800 mt-xs">
              {fmtMoney(stats?.orders_delivered)}
            </p>
          </div>
          <div className="rounded-xl bg-error-container border border-error/20 px-md py-sm">
            <p className="text-label-sm text-on-error-container font-label-bold flex items-center gap-xs">
              <span className="material-symbols-outlined" style={{ fontSize: 16 }}>cancel</span>
              Annulées
            </p>
            <p className="font-headline-md text-headline-md text-on-error-container mt-xs">
              {fmtMoney(stats?.orders_cancelled)}
            </p>
          </div>
        </div>
      </section>

      <section
        aria-labelledby="my-restaurant-title"
        className="relative bg-surface-container-lowest rounded-xl shadow-md border border-surface-variant overflow-hidden"
      >
        <div className="relative h-48">
          {restaurant.image_url ? (
            <img
              src={restaurant.image_url}
              alt={restaurant.name}
              className="absolute inset-0 w-full h-full object-cover"
            />
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(135deg, #a04100 0%, #ff6b00 50%, #ffb693 100%)",
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
          <div className="absolute top-md left-md flex items-center gap-sm">
            <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-surface-container-lowest/90 backdrop-blur-sm font-label-bold text-label-sm text-on-surface">
              <span className="material-symbols-outlined text-primary" style={{ fontSize: 16 }}>
                storefront
              </span>
              Mon restaurant
            </span>
            <span
              className={`inline-flex items-center gap-xs px-md py-xs rounded-full font-label-bold text-label-sm ${
                restaurant.is_active
                  ? "bg-green-100/95 text-green-800"
                  : "bg-error-container/95 text-on-error-container"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  restaurant.is_active ? "bg-green-500" : "bg-error"
                }`}
              />
              {restaurant.is_active ? "Actif" : "Inactif"}
            </span>
          </div>
          <div className="absolute bottom-md left-md right-md text-white">
            <p className="text-label-sm font-label-bold opacity-90">
              #{restaurant.id} · {restaurant.category}
            </p>
            <h2
              id="my-restaurant-title"
              className="font-headline-xl text-headline-xl drop-shadow-lg"
            >
              {restaurant.name}
            </h2>
          </div>
        </div>

        <div className="p-lg">
          {restaurant.description && (
            <p className="text-body-md text-on-surface-variant mb-md">
              {restaurant.description}
            </p>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
            <div className="flex items-start gap-sm">
              <div className="shrink-0 w-9 h-9 rounded-full bg-primary-container/15 flex items-center justify-center text-primary">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  delivery_dining
                </span>
              </div>
              <div>
                <p className="text-label-sm text-on-surface-variant">Livraison</p>
                <p className="font-label-bold">
                  {Number(restaurant.delivery_fee) === 0
                    ? "Gratuite"
                    : `${fmtMoney(restaurant.delivery_fee)} DA`}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-sm">
              <div className="shrink-0 w-9 h-9 rounded-full bg-tertiary-container/30 flex items-center justify-center text-tertiary">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  star
                </span>
              </div>
              <div>
                <p className="text-label-sm text-on-surface-variant">Note moyenne</p>
                <p className="font-label-bold">
                  {reviewsCount > 0 ? `${avgRating.toFixed(1)} / 5` : "—"}
                  <span className="text-label-sm text-on-surface-variant font-label-bold ml-xs">
                    ({reviewsCount})
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-start gap-sm">
              <div className="shrink-0 w-9 h-9 rounded-full bg-secondary-fixed/50 flex items-center justify-center text-secondary">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  restaurant_menu
                </span>
              </div>
              <div>
                <p className="text-label-sm text-on-surface-variant">Plats au menu</p>
                <p className="font-label-bold">
                  {menuItems.length}
                  <span className="text-label-sm text-on-surface-variant font-label-bold ml-xs">
                    ({availableItems} actifs)
                  </span>
                </p>
              </div>
            </div>
            <div className="flex items-start gap-sm">
              <div className="shrink-0 w-9 h-9 rounded-full bg-primary-fixed/40 flex items-center justify-center text-primary">
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                  calendar_month
                </span>
              </div>
              <div>
                <p className="text-label-sm text-on-surface-variant">Sur la plateforme</p>
                <p className="font-label-bold">
                  Depuis {formatJoinDate(restaurant.created_at) || "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-md pt-md border-t border-surface-variant flex items-center justify-between gap-md flex-wrap">
            <p className="text-label-sm text-on-surface-variant">
              Pour modifier les informations du restaurant, contactez un administrateur.
            </p>
            <Link
              href={`/restaurants/${restaurant.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-sm px-md py-2 border border-outline-variant rounded-lg font-label-bold text-label-sm hover:bg-surface-container-low transition-colors"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                open_in_new
              </span>
              Voir la fiche publique
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary">add_circle</span>
          <h2 className="font-headline-md text-headline-md">Ajouter un plat</h2>
        </div>
        <CreateMenuItemForm />
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary">restaurant_menu</span>
          <h2 className="font-headline-md text-headline-md">Menu actuel</h2>
        </div>
        <MenuItemsList initial={menuItems} />
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary">receipt_long</span>
          <h2 className="font-headline-md text-headline-md">Commandes clients</h2>
        </div>
        <RestaurantOrdersTable initial={orders} />
      </section>
    </main>
  );
}
