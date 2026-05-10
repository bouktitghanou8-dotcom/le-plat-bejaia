"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function InscriptionPage() {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get("name") || "").trim();
    const phone = String(fd.get("phone") || "").trim();
    const email = String(fd.get("email") || "").trim();
    const password = String(fd.get("password") || "");
    const confirm = String(fd.get("confirm") || "");

    if (!name || !email || !password) {
      setError("Nom, email et mot de passe sont obligatoires.");
      return;
    }
    if (password.length < 6) {
      setError("Mot de passe minimum 6 caractères.");
      return;
    }
    if (password !== confirm) {
      setError("La confirmation du mot de passe est incorrecte.");
      return;
    }

    setPending(true);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone: phone || null, email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.message || "Inscription impossible.");
      setPending(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="flex-grow flex items-center justify-center pt-24 pb-12 px-4">
      <div className="w-full max-w-[520px]">
        <div className="bg-white rounded-xl shadow-[0_4px_20px_rgba(160,65,0,0.05)] border border-gray-100 overflow-hidden">
          <div className="h-32 bg-primary-container relative overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <h1 className="text-white font-headline-lg text-headline-lg drop-shadow-md">
                  Créer un compte
                </h1>
                <p className="text-white/90 font-body-md text-label-sm">
                  Rejoignez la révolution gourmande à Béjaïa
                </p>
              </div>
            </div>
          </div>
          <div className="p-8">
            <form className="space-y-6" onSubmit={onSubmit}>
              <div className="space-y-1.5">
                <label className="block font-label-bold text-label-bold text-on-surface-variant">
                  Nom complet
                </label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    person
                  </span>
                  <input
                    name="name"
                    type="text"
                    className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                    placeholder="Jean Dupont"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block font-label-bold text-label-bold text-on-surface-variant">
                    Téléphone
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                      call
                    </span>
                    <input
                      name="phone"
                      type="tel"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                      placeholder="05XX XX XX XX"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-label-bold text-label-bold text-on-surface-variant">
                    Email
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                      mail
                    </span>
                    <input
                      name="email"
                      type="email"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                      placeholder="nom@exemple.com"
                    />
                  </div>
                </div>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block font-label-bold text-label-bold text-on-surface-variant">
                    Mot de passe
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                      lock
                    </span>
                    <input
                      name="password"
                      type="password"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block font-label-bold text-label-bold text-on-surface-variant">
                    Confirmer MDP
                  </label>
                  <div className="relative">
                    <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                      lock_reset
                    </span>
                    <input
                      name="confirm"
                      type="password"
                      className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all outline-none"
                      placeholder="••••••••"
                    />
                  </div>
                </div>
              </div>
              <button
                type="submit"
                disabled={pending}
                className="w-full py-4 bg-primary-container text-white font-headline-md text-headline-md rounded-lg shadow-[0_8px_16px_rgba(255,107,0,0.2)] hover:translate-y-[-2px] hover:shadow-[0_12px_24px_rgba(255,107,0,0.3)] active:scale-95 transition-all duration-200 mt-4 disabled:opacity-60"
              >
                {pending ? "Création..." : "Créer mon compte"}
              </button>
              {error && (
                <p className="text-sm text-red-600 mt-2" role="alert">
                  {error}
                </p>
              )}
            </form>
            <div className="mt-8 text-center border-t border-gray-100 pt-6">
              <p className="font-body-md text-gray-500">
                Déjà un compte ?{" "}
                <Link
                  className="text-orange-600 font-label-bold hover:underline decoration-orange-500/30 underline-offset-4 ml-1 transition-all"
                  href="/connexion"
                >
                  Se connecter
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
