import Link from "next/link";
import { redirect } from "next/navigation";
import { queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";

export default async function ConfirmationPage({ params }) {
  const session = await getSession();
  if (!session) redirect("/connexion");
  const { id } = await params;
  const oid = Number(id);
  const validId = Number.isInteger(oid) && oid > 0;

  const order = validId
    ? await queryOne(
        `SELECT o.id, o.restaurant_id, o.total_amount, o.status, o.created_at, o.delivery_address, o.payment_method,
                r.name AS restaurant_name
         FROM orders o
         JOIN restaurants r ON r.id = o.restaurant_id
         WHERE o.id = ? AND o.client_id = ?`,
        [oid, session.id]
      )
    : null;

  if (!order) {
    return (
      <main className="pt-24 pb-12 max-w-3xl mx-auto px-6 text-center">
        <h1 className="font-headline-lg text-headline-lg mb-md">
          Commande introuvable
        </h1>
        <p className="text-on-surface-variant mb-lg">
          Cette commande n&apos;existe pas ou ne vous appartient pas.
        </p>
        <Link
          href="/historique"
          className="inline-block px-lg py-md bg-primary-container text-white rounded-xl"
        >
          Voir mes commandes
        </Link>
      </main>
    );
  }

  return (
    <main className="pt-24 pb-12 max-w-3xl mx-auto px-6">
      <div className="bg-white rounded-xl shadow-xl border border-surface-variant p-xl">
        <div className="flex flex-col items-center text-center mb-xl">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-lg">
            <span
              className="material-symbols-outlined text-green-600"
              style={{ fontSize: 48 }}
            >
              check_circle
            </span>
          </div>
          <h1 className="font-headline-xl text-headline-xl mb-sm">
            Commande confirmée !
          </h1>
          <p className="font-body-lg text-on-surface-variant">
            Merci, votre commande #{order.id} a bien été enregistrée.
          </p>
        </div>
        <div className="border-t border-surface-variant pt-lg space-y-md">
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Restaurant</span>
            <span className="font-label-bold">{order.restaurant_name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Statut</span>
            <span className="font-label-bold capitalize">{order.status}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Adresse</span>
            <span className="font-label-bold text-right">
              {order.delivery_address || "—"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Paiement</span>
            <span className="font-label-bold capitalize">
              {order.payment_method}
            </span>
          </div>
          <div className="flex justify-between border-t border-surface-variant pt-md">
            <span className="font-headline-md text-headline-md">Total</span>
            <span className="font-headline-md text-headline-md text-primary">
              {Number(order.total_amount).toLocaleString()} DA
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-md mt-xl">
          <Link
            href={`/suivi/${order.id}`}
            className="text-center px-lg py-md bg-primary-container text-white rounded-xl font-label-bold"
          >
            Suivre la commande
          </Link>
          <Link
            href="/historique"
            className="text-center px-lg py-md border border-outline-variant rounded-xl font-label-bold"
          >
            Voir l&apos;historique
          </Link>
        </div>
        <div className="mt-md">
          <Link
            href={`/avis/${order.restaurant_id}`}
            className="flex items-center justify-center gap-sm w-full px-lg py-md border border-primary text-primary rounded-xl font-label-bold hover:bg-primary-container/10 transition-all"
          >
            <span className="material-symbols-outlined">star</span>
            Laisser un avis sur {order.restaurant_name}
          </Link>
        </div>
      </div>
    </main>
  );
}
