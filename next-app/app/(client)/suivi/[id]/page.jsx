import Link from "next/link";
import { redirect } from "next/navigation";
import { queryOne } from "@/lib/db";
import { getSession } from "@/lib/auth";

const STATUS_LABELS = {
  pending: "En attente",
  confirmed: "Confirmée",
  preparing: "En préparation",
  on_the_way: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

const STATUS_ORDER = [
  "pending",
  "confirmed",
  "preparing",
  "on_the_way",
  "delivered",
];

export default async function SuiviPage({ params }) {
  const session = await getSession();
  if (!session) redirect("/connexion");
  const { id } = await params;
  const oid = Number(id);
  const validId = Number.isInteger(oid) && oid > 0;

  const order = validId
    ? await queryOne(
        `SELECT o.id, o.total_amount, o.status, o.created_at, o.delivery_address,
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
        <Link href="/historique" className="text-primary underline">
          Voir mes commandes
        </Link>
      </main>
    );
  }

  const currentIdx = STATUS_ORDER.indexOf(order.status);

  return (
    <main className="pt-24 pb-12 max-w-3xl mx-auto px-6">
      <div className="mb-xl">
        <h1 className="font-headline-xl text-headline-xl mb-sm">
          Suivi de commande #{order.id}
        </h1>
        <p className="text-body-lg text-on-surface-variant">
          {order.restaurant_name} —{" "}
          {Number(order.total_amount).toLocaleString()} DA
        </p>
      </div>
      <div className="bg-white rounded-xl shadow-xl border border-surface-variant p-xl">
        {order.status === "cancelled" ? (
          <div className="text-center py-lg">
            <span
              className="material-symbols-outlined text-error"
              style={{ fontSize: 64 }}
            >
              cancel
            </span>
            <p className="font-headline-md text-headline-md mt-md text-error">
              Commande annulée
            </p>
          </div>
        ) : (
          <ol className="space-y-lg">
            {STATUS_ORDER.map((s, i) => {
              const done = i <= currentIdx;
              return (
                <li key={s} className="flex items-center gap-md">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      done
                        ? "bg-primary-container text-white"
                        : "bg-gray-100 text-gray-400"
                    }`}
                  >
                    <span className="material-symbols-outlined">
                      {done ? "check" : "schedule"}
                    </span>
                  </div>
                  <div>
                    <p
                      className={`font-label-bold ${
                        done ? "text-on-surface" : "text-on-surface-variant"
                      }`}
                    >
                      {STATUS_LABELS[s]}
                    </p>
                    {i === currentIdx && (
                      <p className="text-label-sm text-primary">En cours</p>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <div className="mt-xl pt-lg border-t border-surface-variant">
          <p className="text-on-surface-variant">
            <span className="material-symbols-outlined align-middle text-base mr-1">
              location_on
            </span>
            {order.delivery_address || "Adresse non renseignée"}
          </p>
        </div>
      </div>
    </main>
  );
}
