import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import AdminOrdersTable from "./_components/AdminOrdersTable";
import AdminRestaurantsTable from "./_components/AdminRestaurantsTable";
import AdminUsersTable from "./_components/AdminUsersTable";
import CreateRestaurantForm from "./_components/CreateRestaurantForm";
import CreateUserForm from "./_components/CreateUserForm";

function fmtMoney(n) {
  return Number(n || 0).toLocaleString("fr-FR");
}

export default async function AdminDashboard() {
  const session = await getSession();
  if (!session || session.role !== "admin") {
    redirect("/connexion?from=/admin");
  }

  const [
    clients,
    restaurantCount,
    orderCount,
    revenueRow,
    users,
    restaurants,
    orders,
  ] = await Promise.all([
    queryOne("SELECT COUNT(*) AS count FROM users WHERE role = 'client'"),
    queryOne("SELECT COUNT(*) AS count FROM restaurants"),
    queryOne("SELECT COUNT(*) AS count FROM orders"),
    queryOne(
      "SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE status <> 'cancelled'"
    ),
    query(
      "SELECT id, name, email, phone, role, restaurant_id, created_at FROM users ORDER BY created_at DESC"
    ),
    query("SELECT * FROM restaurants ORDER BY created_at DESC"),
    query(`
      SELECT o.id, o.client_id, o.restaurant_id, o.total_amount, o.status, o.created_at,
             u.name AS client_name, r.name AS restaurant_name
      FROM orders o
      JOIN users u ON u.id = o.client_id
      JOIN restaurants r ON r.id = o.restaurant_id
      ORDER BY o.created_at DESC
    `),
  ]);

  const stats = {
    clients: Number(clients.count),
    restaurants: Number(restaurantCount.count),
    orders: Number(orderCount.count),
    revenue: revenueRow.total,
  };

  return (
    <main className="pt-24 pb-12 max-w-6xl mx-auto px-6 space-y-6">
      <div>
        <p className="text-label-sm uppercase tracking-widest text-primary mb-xs font-label-bold">
          Administration
        </p>
        <h1 className="font-headline-xl text-headline-xl">Tableau de bord</h1>
        <p className="text-body-lg text-on-surface-variant mt-xs">
          Pilotez la plateforme : clients, restaurants, commandes et chiffre d&apos;affaires.
        </p>
      </div>

      <section aria-label="Statistiques globales">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-md">
          <article className="relative bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 -mr-8 -mt-8 rounded-full bg-primary-container/10" />
            <div className="relative">
              <div className="flex items-center gap-sm text-on-surface-variant text-label-sm">
                <span className="material-symbols-outlined text-primary-container" style={{ fontSize: 20 }}>
                  payments
                </span>
                Chiffre d&apos;affaires
              </div>
              <p className="font-headline-lg text-headline-lg text-primary mt-xs leading-none">
                {fmtMoney(stats.revenue)}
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
                {fmtMoney(stats.orders)}
              </p>
              <p className="text-label-sm text-on-surface-variant mt-sm">
                Toutes plateformes confondues
              </p>
            </div>
          </article>

          <article className="relative bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 -mr-8 -mt-8 rounded-full bg-primary-fixed/40" />
            <div className="relative">
              <div className="flex items-center gap-sm text-on-surface-variant text-label-sm">
                <span className="material-symbols-outlined text-primary" style={{ fontSize: 20 }}>
                  groups
                </span>
                Clients
              </div>
              <p className="font-headline-lg text-headline-lg text-on-surface mt-xs leading-none">
                {fmtMoney(stats.clients)}
              </p>
              <p className="text-label-sm text-on-surface-variant mt-sm">
                Comptes clients inscrits
              </p>
            </div>
          </article>

          <article className="relative bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg overflow-hidden">
            <div className="absolute right-0 top-0 w-24 h-24 -mr-8 -mt-8 rounded-full bg-secondary-fixed/50" />
            <div className="relative">
              <div className="flex items-center gap-sm text-on-surface-variant text-label-sm">
                <span className="material-symbols-outlined text-secondary" style={{ fontSize: 20 }}>
                  storefront
                </span>
                Restaurants
              </div>
              <p className="font-headline-lg text-headline-lg text-on-surface mt-xs leading-none">
                {fmtMoney(stats.restaurants)}
              </p>
              <p className="text-label-sm text-on-surface-variant mt-sm">
                Partenaires actifs
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary">person_add</span>
          <h2 className="font-headline-md text-headline-md">Créer un utilisateur</h2>
        </div>
        <CreateUserForm restaurants={restaurants} />
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary">add_business</span>
          <h2 className="font-headline-md text-headline-md">Créer un restaurant</h2>
        </div>
        <CreateRestaurantForm />
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary">receipt_long</span>
          <h2 className="font-headline-md text-headline-md">Commandes</h2>
        </div>
        <AdminOrdersTable initial={orders} />
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary">storefront</span>
          <h2 className="font-headline-md text-headline-md">Restaurants</h2>
        </div>
        <AdminRestaurantsTable initial={restaurants} />
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant p-lg">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-primary">groups</span>
          <h2 className="font-headline-md text-headline-md">Utilisateurs</h2>
        </div>
        <AdminUsersTable
          initial={users}
          restaurants={restaurants}
          currentUserId={session.id}
        />
      </section>
    </main>
  );
}
