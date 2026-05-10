"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function CancelOrderButton({ orderId }) {
  const router = useRouter();
  const [cancelled, setCancelled] = useState(false);
  const [pending, setPending] = useState(false);

  async function onClick() {
    if (cancelled || pending) return;
    if (!window.confirm("Voulez-vous vraiment annuler cette commande ?")) return;

    setPending(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "PATCH",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(data.message || "Annulation impossible.");
        setPending(false);
        return;
      }
      setCancelled(true);
      router.refresh();
    } catch (err) {
      console.error(err);
      alert("Erreur réseau. Veuillez réessayer.");
    } finally {
      setPending(false);
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={cancelled || pending}
      className={`inline-flex items-center gap-xs font-label-bold text-error hover:underline ${
        cancelled || pending ? "opacity-60 cursor-not-allowed" : ""
      }`}
    >
      <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
        {pending ? "hourglass_top" : cancelled ? "block" : "cancel"}
      </span>
      {pending
        ? "Annulation…"
        : cancelled
        ? "Commande annulée"
        : "Annuler"}
    </button>
  );
}
