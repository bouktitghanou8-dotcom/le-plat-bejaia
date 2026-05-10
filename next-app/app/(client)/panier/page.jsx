"use client";

import Link from "next/link";
import { useCart } from "@/components/cart/CartProvider";

const FRAIS_LIVRAISON = 200;
const REDUCTION = 150;
const SEUIL_LIVRAISON_GRATUITE = 2500;

export default function PanierPage() {
  const { items, remove, setQty, total, hydrated, clear, count } = useCart();

  if (!hydrated) {
    return (
      <main className="pt-24 pb-12 max-w-7xl mx-auto px-6 text-on-surface-variant">
        Chargement…
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="pt-24 pb-12 max-w-3xl mx-auto px-6">
        <div className="bg-surface-container-lowest border border-surface-variant rounded-xl shadow-md p-xl text-center">
          <div className="w-32 h-32 mx-auto rounded-full bg-primary-container/10 flex items-center justify-center mb-md">
            <span
              className="material-symbols-outlined text-primary-container"
              style={{ fontSize: 72 }}
            >
              shopping_basket
            </span>
          </div>
          <h2 className="font-headline-lg text-headline-lg mb-sm">
            Votre panier est vide
          </h2>
          <p className="text-body-md text-on-surface-variant max-w-md mx-auto mb-lg">
            On dirait que vous n&apos;avez pas encore choisi votre festin.
            Explorez les délices de Béjaïa !
          </p>
          <Link
            href="/recherche"
            className="inline-flex items-center gap-sm px-lg py-md bg-primary-container text-white rounded-xl font-label-bold hover:bg-primary transition-all active:scale-95 shadow-md"
          >
            <span className="material-symbols-outlined">explore</span>
            Découvrir les restaurants
          </Link>
        </div>
      </main>
    );
  }

  const sousTotal = total;
  const livraisonOfferte = sousTotal >= SEUIL_LIVRAISON_GRATUITE;
  const fraisAffiches = livraisonOfferte ? 0 : FRAIS_LIVRAISON;
  const totalFinal = Math.max(0, sousTotal + fraisAffiches - REDUCTION);
  const restePourLivraisonGratuite = Math.max(
    0,
    SEUIL_LIVRAISON_GRATUITE - sousTotal
  );
  const progression = Math.min(
    100,
    (sousTotal / SEUIL_LIVRAISON_GRATUITE) * 100
  );

  function handleClear() {
    if (window.confirm("Vider entièrement le panier ?")) clear();
  }

  return (
    <main className="pt-24 pb-12 max-w-7xl mx-auto px-6">
      <div className="mb-xl flex flex-col md:flex-row md:items-end md:justify-between gap-md">
        <div>
          <p className="text-label-sm uppercase tracking-widest text-primary mb-xs font-label-bold">
            Votre commande
          </p>
          <h1 className="font-headline-xl text-headline-xl text-on-surface">
            Mon panier
          </h1>
          <p className="text-body-lg text-on-surface-variant mt-xs">
            {count} article{count > 1 ? "s" : ""} prêt
            {count > 1 ? "s" : ""} pour le festin.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClear}
          className="inline-flex items-center gap-xs text-error font-label-bold hover:underline"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
            delete_sweep
          </span>
          Vider le panier
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
        <section className="lg:col-span-8 space-y-md">
          <div className="bg-surface-container-lowest border border-surface-variant rounded-xl p-md">
            <div className="flex items-center justify-between mb-xs">
              <p className="text-label-sm font-label-bold text-on-surface-variant flex items-center gap-xs">
                <span
                  className="material-symbols-outlined text-primary"
                  style={{ fontSize: 18 }}
                >
                  local_shipping
                </span>
                {livraisonOfferte
                  ? "Livraison offerte !"
                  : `Plus que ${restePourLivraisonGratuite.toLocaleString()} DA pour la livraison gratuite`}
              </p>
              <span className="text-label-sm text-on-surface-variant">
                {Math.round(progression)}%
              </span>
            </div>
            <div className="h-2 bg-surface-container rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  livraisonOfferte ? "bg-green-500" : "bg-primary-container"
                }`}
                style={{ width: `${progression}%` }}
              />
            </div>
          </div>

          {items.map((it) => (
            <article
              key={
                it.menuItemId != null && it.restaurantId != null
                  ? `${it.menuItemId}@${it.restaurantId}`
                  : it.name
              }
              className="bg-surface-container-lowest border border-surface-variant rounded-xl p-md flex gap-md hover:shadow-md transition-all"
            >
              <div className="shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden flex items-center justify-center bg-primary-container/10">
                {it.image_url ? (
                  <img
                    src={it.image_url}
                    alt={it.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <span
                    className="material-symbols-outlined text-primary-container"
                    style={{ fontSize: 40 }}
                  >
                    restaurant
                  </span>
                )}
              </div>
              <div className="flex flex-col justify-between flex-grow min-w-0">
                <div>
                  <div className="flex justify-between items-start gap-sm">
                    <h3 className="font-headline-md text-headline-md truncate">
                      {it.name}
                    </h3>
                    <button
                      type="button"
                      onClick={() => remove(it)}
                      className="shrink-0 text-on-surface-variant hover:text-error transition-colors"
                      aria-label={`Retirer ${it.name}`}
                      title="Retirer du panier"
                    >
                      <span className="material-symbols-outlined">close</span>
                    </button>
                  </div>
                  <p className="text-label-sm text-on-surface-variant mt-xs flex items-center gap-xs flex-wrap">
                    {it.category && (
                      <span className="inline-flex items-center px-md py-[2px] rounded-full bg-primary-fixed/40 text-on-primary-fixed-variant font-label-bold">
                        {it.category}
                      </span>
                    )}
                    <span>
                      {Number(it.price).toLocaleString()} DA / unité
                    </span>
                  </p>
                </div>
                <div className="flex items-end justify-between gap-md mt-md flex-wrap">
                  <div className="inline-flex items-center bg-surface-container-low rounded-lg p-1 border border-outline-variant">
                    <button
                      type="button"
                      onClick={() =>
                        it.qty > 1 ? setQty(it, it.qty - 1) : remove(it)
                      }
                      className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-surface-container-lowest hover:shadow-sm text-primary transition-all active:scale-90"
                      aria-label="Diminuer la quantité"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 20 }}
                      >
                        remove
                      </span>
                    </button>
                    <span className="px-md font-label-bold text-label-bold min-w-[2rem] text-center">
                      {it.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQty(it, it.qty + 1)}
                      className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-surface-container-lowest hover:shadow-sm text-primary transition-all active:scale-90"
                      aria-label="Augmenter la quantité"
                    >
                      <span
                        className="material-symbols-outlined"
                        style={{ fontSize: 20 }}
                      >
                        add
                      </span>
                    </button>
                  </div>
                  <div className="text-right">
                    <p className="font-headline-md text-headline-md text-primary leading-none">
                      {(it.price * it.qty).toLocaleString()} DA
                    </p>
                  </div>
                </div>
              </div>
            </article>
          ))}

          <Link
            href="/recherche"
            className="inline-flex items-center gap-sm text-primary font-label-bold hover:underline mt-sm"
          >
            <span className="material-symbols-outlined">arrow_back</span>
            Continuer mes achats
          </Link>
        </section>

        <aside className="lg:col-span-4 lg:sticky lg:top-28">
          <div className="bg-surface-container-lowest border border-surface-variant rounded-xl shadow-xl overflow-hidden">
            <div className="p-lg bg-primary-fixed/30 border-b border-surface-variant">
              <h2 className="font-headline-md text-headline-md text-on-surface flex items-center gap-sm">
                <span className="material-symbols-outlined text-primary">
                  receipt_long
                </span>
                Récapitulatif
              </h2>
              <p className="text-label-sm text-on-surface-variant mt-xs">
                Vérifiez avant de confirmer.
              </p>
            </div>

            <div className="p-lg space-y-md">
              <div className="space-y-sm pb-md border-b border-surface-variant">
                <div className="flex justify-between items-center">
                  <span className="text-body-md text-on-surface-variant">
                    Sous-total ({count} article{count > 1 ? "s" : ""})
                  </span>
                  <span className="font-label-bold text-on-surface">
                    {sousTotal.toLocaleString()} DA
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-body-md text-on-surface-variant flex items-center gap-xs">
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: 18 }}
                    >
                      delivery_dining
                    </span>
                    Frais de livraison
                  </span>
                  {livraisonOfferte ? (
                    <span className="font-label-bold text-green-700 flex items-center gap-xs">
                      <span className="line-through text-on-surface-variant text-label-sm">
                        {FRAIS_LIVRAISON} DA
                      </span>
                      Offert
                    </span>
                  ) : (
                    <span className="font-label-bold text-on-surface">
                      {FRAIS_LIVRAISON} DA
                    </span>
                  )}
                </div>
                <div className="flex justify-between items-center text-primary">
                  <span className="font-label-bold flex items-center gap-xs">
                    <span
                      className="material-symbols-outlined"
                      style={{ fontSize: 18 }}
                    >
                      sell
                    </span>
                    Réduction locale
                  </span>
                  <span className="font-label-bold">
                    -{REDUCTION.toLocaleString()} DA
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-baseline">
                <span className="font-headline-md text-headline-md">Total</span>
                <span className="font-headline-lg text-headline-lg text-primary">
                  {totalFinal.toLocaleString()} DA
                </span>
              </div>

              <Link
                href="/paiement"
                className="flex items-center justify-center gap-sm w-full bg-primary-container text-white py-4 rounded-xl shadow-lg hover:bg-primary hover:shadow-xl hover:-translate-y-0.5 transition-all active:scale-95 font-label-bold"
              >
                Confirmer la commande
                <span className="material-symbols-outlined">arrow_forward</span>
              </Link>

              <div className="flex items-center justify-center gap-sm text-label-sm text-on-surface-variant pt-xs">
                <span
                  className="material-symbols-outlined"
                  style={{ fontSize: 18 }}
                >
                  lock
                </span>
                Paiement sécurisé — espèces ou carte
              </div>
            </div>
          </div>
        </aside>
      </div>
    </main>
  );
}
