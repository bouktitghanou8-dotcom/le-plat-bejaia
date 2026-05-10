import Link from "next/link";
import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import { getSession } from "@/lib/auth";
import CancelOrderButton from "./CancelOrderButton";

const STATUS_LABELS = {
  pending: "En attente",
  confirmed: "Confirmée",
  preparing: "En préparation",
  on_the_way: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

const STATUS_STYLES = {
  pending: {
    badge: "bg-surface-container-high text-on-surface-variant",
    accent: "bg-on-surface-variant/40",
    icon: "schedule",
  },
  confirmed: {
    badge: "bg-tertiary-container/30 text-tertiary",
    accent: "bg-tertiary",
    icon: "task_alt",
  },
  preparing: {
    badge: "bg-primary-fixed text-on-primary-fixed-variant",
    accent: "bg-primary-container",
    icon: "restaurant",
  },
  on_the_way: {
    badge: "bg-primary-container text-white",
    accent: "bg-primary-container",
    icon: "delivery_dining",
  },
  delivered: {
    badge: "bg-green-100 text-green-800",
    accent: "bg-green-500",
    icon: "check_circle",
  },
  cancelled: {
    badge: "bg-error-container text-on-error-container",
    accent: "bg-error",
    icon: "cancel",
  },
};

function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatTime(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function restaurantInitial(name) {
  if (!name) return "?";
  const trimmed = name.trim();
  return trimmed.charAt(0).toUpperCase();
}

export default async function HistoriquePage() {
  const session = await getSession();
  if (!session) redirect("/connexion");

  const orders = await query(
    `SELECT o.id, o.restaurant_id, o.total_amount, o.status, o.created_at, r.name AS restaurant_name
     FROM orders o
     JOIN restaurants r ON r.id = o.restaurant_id
     WHERE o.client_id = ?
     ORDER BY o.created_at DESC`,
    [session.id]
  );

  const totalSpent = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  return (
    <main className="pt-24 pb-12 max-w-5xl mx-auto px-6">
      <div className="mb-xl flex flex-col md:flex-row md:items-end md:justify-between gap-md">
        <div>
          <p className="text-label-sm uppercase tracking-widest text-primary mb-xs font-label-bold">
            Votre historique
          </p>
          <h1 className="font-headline-xl text-headline-xl mb-sm">
            Mes commandes
          </h1>
          <p className="text-body-lg text-on-surface-variant">
            Retrouvez l&apos;historique de vos festins.
          </p>
        </div>
        {orders.length > 0 && (
          <div className="flex gap-md">
            <div className="bg-surface-container-lowest rounded-xl border border-surface-variant px-md py-sm text-center min-w-[120px]">
              <p className="text-label-sm text-on-surface-variant">Commandes</p>
              <p className="font-headline-md text-headline-md">
                {orders.length}
              </p>
            </div>
            <div className="bg-surface-container-lowest rounded-xl border border-surface-variant px-md py-sm text-center min-w-[140px]">
              <p className="text-label-sm text-on-surface-variant">Total dépensé</p>
              <p className="font-headline-md text-headline-md text-primary">
                {totalSpent.toLocaleString()} DA
              </p>
            </div>
          </div>
        )}
      </div>

      {orders.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-xl shadow-md p-xl text-center border border-surface-variant">
          <div className="w-20 h-20 mx-auto rounded-full bg-primary-container/10 flex items-center justify-center">
            <span
              className="material-symbols-outlined text-primary-container"
              style={{ fontSize: 48 }}
            >
              receipt_long
            </span>
          </div>
          <p className="font-headline-md text-headline-md mt-md">
            Aucune commande pour le moment
          </p>
          <p className="text-body-md text-on-surface-variant mt-xs">
            Découvrez les meilleurs restaurants de Béjaïa et passez votre première commande.
          </p>
          <Link
            href="/recherche"
            className="inline-flex items-center gap-sm mt-lg px-lg py-md bg-primary-container text-white rounded-xl font-label-bold hover:bg-primary transition-all active:scale-95"
          >
            <span className="material-symbols-outlined">explore</span>
            Découvrir les restaurants
          </Link>
        </div>
      ) : (
        <ul className="space-y-md">
          {orders.map((o) => {
            const style = STATUS_STYLES[o.status] || STATUS_STYLES.pending;
            const canCancel =
              o.status !== "cancelled" &&
              o.status !== "delivered" &&
              o.status !== "on_the_way";
            const canReview = o.status !== "cancelled";
            return (
              <li
                key={o.id}
                className="relative bg-surface-container-lowest rounded-xl shadow-sm border border-surface-variant overflow-hidden hover:shadow-md hover:-translate-y-0.5 transition-all"
              >
                <div className={`absolute left-0 top-0 bottom-0 w-1 ${style.accent}`} />
                <div className="p-lg pl-[calc(theme(spacing.lg)+0.25rem)]">
                  <div className="flex items-start gap-md">
                    <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-headline-md text-headline-md shadow-sm">
                      {restaurantInitial(o.restaurant_name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-md flex-wrap">
                        <div className="min-w-0">
                          <p className="font-headline-md text-headline-md truncate">
                            {o.restaurant_name}
                          </p>
                          <p className="text-label-sm text-on-surface-variant mt-xs flex items-center gap-xs flex-wrap">
                            <span className="font-label-bold">#{o.id}</span>
                            <span aria-hidden="true">•</span>
                            <span>{formatDate(o.created_at)}</span>
                            <span aria-hidden="true">•</span>
                            <span>{formatTime(o.created_at)}</span>
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-headline-md text-headline-md text-primary leading-none">
                            {Number(o.total_amount).toLocaleString()} DA
                          </p>
                        </div>
                      </div>
                      <div className="mt-md flex items-center gap-md flex-wrap">
                        <span
                          className={`inline-flex items-center gap-xs px-md py-xs rounded-full font-label-bold text-label-sm ${style.badge}`}
                        >
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: 16 }}
                          >
                            {style.icon}
                          </span>
                          {STATUS_LABELS[o.status] || o.status}
                        </span>
                      </div>
                      <div className="mt-md pt-md border-t border-surface-variant flex items-center gap-md flex-wrap">
                        <Link
                          href={`/suivi/${o.id}`}
                          className="inline-flex items-center gap-xs text-primary font-label-bold hover:underline"
                        >
                          <span
                            className="material-symbols-outlined"
                            style={{ fontSize: 18 }}
                          >
                            visibility
                          </span>
                          Voir le suivi
                        </Link>
                        {canReview && (
                          <Link
                            href={`/avis/${o.restaurant_id}`}
                            className="inline-flex items-center gap-xs text-primary font-label-bold hover:underline"
                          >
                            <span
                              className="material-symbols-outlined"
                              style={{ fontSize: 18 }}
                            >
                              star
                            </span>
                            Laisser un avis
                          </Link>
                        )}
                        {canCancel && (
                          <span className="ml-auto">
                            <CancelOrderButton orderId={o.id} />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
