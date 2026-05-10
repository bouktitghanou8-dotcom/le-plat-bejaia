"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart/CartProvider";
import CardPaymentModal from "./CardPaymentModal";

export default function PaiementPage() {
  const router = useRouter();
  const { items, total, clear, hydrated } = useCart();
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [cardApiError, setCardApiError] = useState(null);

  const FRAIS = 150;
  const subtotal = total;
  const grand = subtotal + FRAIS;

  function validateBeforeOrder() {
    if (!address.trim()) {
      setError("Veuillez saisir votre adresse de livraison");
      return null;
    }
    if (items.length === 0) {
      setError("Votre panier est vide.");
      return null;
    }
    const restoIds = new Set(items.map((x) => x.restaurantId));
    if (restoIds.size > 1) {
      setError(
        "Votre panier contient des articles de plusieurs restaurants. Videz le panier pour passer une commande."
      );
      return null;
    }
    const restaurantId = items[0].restaurantId;
    if (!restaurantId) {
      setError(
        "Restaurant introuvable. Retournez au menu pour ajouter des articles."
      );
      return null;
    }
    const itemsWithoutId = items.filter((x) => !x.menuItemId);
    if (itemsWithoutId.length) {
      setError(
        "Certains articles n'ont pas d'identifiant menu. Re-ajoutez-les depuis la fiche restaurant."
      );
      return null;
    }
    return restaurantId;
  }

  async function submitOrder(restaurantId) {
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurantId: Number(restaurantId),
        items: items.map((x) => ({
          menuItemId: Number(x.menuItemId),
          quantity: x.qty,
        })),
        deliveryAddress: address.trim(),
        paymentMethod,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, message: data.message || "Erreur de création de commande." };
    }
    return { ok: true, orderId: data.orderId };
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);

    const restaurantId = validateBeforeOrder();
    if (!restaurantId) return;

    if (paymentMethod === "card") {
      setCardApiError(null);
      setCardModalOpen(true);
      return;
    }

    setPending(true);
    const result = await submitOrder(restaurantId);
    if (!result.ok) {
      setError(result.message);
      setPending(false);
      return;
    }
    clear();
    router.push(`/confirmation/${result.orderId}`);
  }

  async function onCardConfirm() {
    const restaurantId = items[0]?.restaurantId;
    if (!restaurantId) {
      setCardApiError("Restaurant introuvable.");
      return;
    }
    setPending(true);
    setCardApiError(null);
    const result = await submitOrder(restaurantId);
    if (!result.ok) {
      setCardApiError(result.message);
      setPending(false);
      return;
    }
    setCardModalOpen(false);
    clear();
    router.push(`/confirmation/${result.orderId}`);
  }

  function onCardClose() {
    if (pending) return;
    setCardModalOpen(false);
    setCardApiError(null);
  }

  if (!hydrated) {
    return <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto">Chargement…</main>;
  }

  return (
    <main className="pt-24 pb-12 px-6 max-w-7xl mx-auto">
      <header className="mb-xl">
        <h1 className="font-headline-xl text-headline-xl text-on-surface mb-2">
          Finalisez votre commande
        </h1>
        <p className="font-body-lg text-body-lg text-on-surface-variant">
          Vérifiez vos informations avant de confirmer la saveur.
        </p>
      </header>
      <form
        onSubmit={onSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start"
      >
        <div className="lg:col-span-8 space-y-lg">
          <section className="bg-surface-container-lowest rounded-xl p-lg soft-shadow border border-surface-variant">
            <div className="flex items-center gap-sm mb-lg">
              <span className="material-symbols-outlined text-primary">
                location_on
              </span>
              <h2 className="font-headline-md text-headline-md">
                Adresse de livraison
              </h2>
            </div>
            <div>
              <label className="font-label-bold text-label-bold mb-2 block text-on-surface-variant">
                Quartier ou Rue à Béjaïa
              </label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-surface-container-low border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
                placeholder="Ex: Cité 1000 logements, Ihaddaden..."
                type="text"
                required
              />
            </div>
          </section>
          <section className="bg-surface-container-lowest rounded-xl p-lg soft-shadow border border-surface-variant">
            <div className="flex items-center gap-sm mb-lg">
              <span className="material-symbols-outlined text-primary">
                payments
              </span>
              <h2 className="font-headline-md text-headline-md">
                Mode de paiement
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
              {[
                {
                  id: "cash",
                  label: "Espèces à la livraison",
                  sub: "Payez au livreur",
                  icon: "payments",
                },
                {
                  id: "card",
                  label: "Carte bancaire",
                  sub: "CIB ou Edahabia",
                  icon: "credit_card",
                },
              ].map((opt) => (
                <label
                  key={opt.id}
                  className="relative cursor-pointer group"
                >
                  <input
                    type="radio"
                    name="payment"
                    value={opt.id}
                    checked={paymentMethod === opt.id}
                    onChange={() => setPaymentMethod(opt.id)}
                    className="peer sr-only"
                  />
                  <div className="p-md border-2 border-surface-variant rounded-xl group-hover:bg-surface-container-low peer-checked:border-primary peer-checked:bg-primary-fixed/10 transition-all">
                    <div className="flex items-center gap-md">
                      <div className="bg-surface-container-high p-3 rounded-full text-primary">
                        <span className="material-symbols-outlined">
                          {opt.icon}
                        </span>
                      </div>
                      <div>
                        <div className="font-label-bold text-on-surface">
                          {opt.label}
                        </div>
                        <div className="text-label-sm text-on-surface-variant">
                          {opt.sub}
                        </div>
                      </div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </section>
        </div>
        <div className="lg:col-span-4 sticky top-32">
          <section className="bg-surface-container-lowest rounded-xl shadow-xl border border-surface-variant overflow-hidden">
            <div className="p-lg bg-primary-container/10 border-b border-surface-variant">
              <h2 className="font-headline-md text-headline-md text-on-primary-container">
                Votre commande
              </h2>
            </div>
            <div className="p-lg space-y-md">
              {items.map((it) => (
                <div
                  key={
                    it.menuItemId != null && it.restaurantId != null
                      ? `${it.menuItemId}@${it.restaurantId}`
                      : it.name
                  }
                  className="flex justify-between items-start"
                >
                  <div>
                    <div className="font-label-bold text-on-surface">
                      {it.name}
                    </div>
                    <div className="text-label-sm text-on-surface-variant">
                      Quantité: {it.qty}
                    </div>
                  </div>
                  <div className="font-label-bold">
                    {(it.price * it.qty).toLocaleString()} DA
                  </div>
                </div>
              ))}
              <div className="border-t border-surface-variant pt-md space-y-2">
                <div className="flex justify-between text-on-surface-variant">
                  <span>Sous-total</span>
                  <span>{subtotal.toLocaleString()} DA</span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>Frais de livraison</span>
                  <span>{FRAIS} DA</span>
                </div>
                <div className="flex justify-between items-center pt-md border-t border-primary/20">
                  <span className="font-headline-md text-headline-md">
                    Total
                  </span>
                  <span className="font-headline-md text-headline-md text-primary">
                    {grand.toLocaleString()} DA
                  </span>
                </div>
              </div>
              <button
                type="submit"
                disabled={pending}
                className="w-full bg-primary-container text-white hover:bg-primary transition-all rounded-lg py-4 font-headline-md text-headline-md shadow-lg active:scale-95 mt-lg disabled:opacity-60"
              >
                {pending
                  ? "Validation…"
                  : paymentMethod === "card"
                  ? "Valider et payer par carte"
                  : "Valider et payer"}
              </button>
              {error && (
                <p className="text-sm text-red-600 text-center" role="alert">
                  {error}
                </p>
              )}
              <p className="text-center text-label-sm text-on-surface-variant">
                En validant, vous acceptez nos{" "}
                <Link className="underline" href="#">
                  Conditions Générales
                </Link>
                .
              </p>
            </div>
          </section>
        </div>
      </form>
      <CardPaymentModal
        open={cardModalOpen}
        onClose={onCardClose}
        onConfirm={onCardConfirm}
        pending={pending}
        apiError={cardApiError}
      />
    </main>
  );
}
