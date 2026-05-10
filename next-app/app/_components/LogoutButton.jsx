"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    if (pending) return;
    setPending(true);
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {
      // ignore — la session sera de toute façon réévaluée au prochain rendu
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={pending}
      className="px-6 py-2 bg-primary-container text-white text-label-bold font-plus-jakarta rounded-lg active:scale-95 duration-200 shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {pending ? "Déconnexion…" : "Déconnexion"}
    </button>
  );
}
