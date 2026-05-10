"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";

function ConnexionForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: String(fd.get("email") || ""),
        password: String(fd.get("password") || ""),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.message || "Connexion impossible.");
      setPending(false);
      return;
    }
    const from = search.get("from");
    const role = data.user?.role;
    const target =
      from ||
      (role === "admin"
        ? "/admin"
        : role === "restaurateur"
          ? "/restaurateur"
          : "/dashboard");
    router.push(target);
    router.refresh();
  }

  return (
    <form className="flex flex-col gap-lg" onSubmit={onSubmit}>
      <div className="flex flex-col gap-xs">
        <label
          className="font-label-bold text-label-bold text-on-surface-variant"
          htmlFor="email"
        >
          Email
        </label>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline text-[20px]">
            mail
          </span>
          <input
            className="w-full pl-[48px] pr-md py-md bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md text-body-md"
            id="email"
            name="email"
            placeholder="votre@email.com"
            required
            type="email"
          />
        </div>
      </div>
      <div className="flex flex-col gap-xs">
        <div className="flex justify-between items-center">
          <label
            className="font-label-bold text-label-bold text-on-surface-variant"
            htmlFor="password"
          >
            Mot de passe
          </label>
          <a
            className="font-label-bold text-label-sm text-primary hover:underline underline-offset-4"
            href="#"
          >
            Mot de passe oublié ?
          </a>
        </div>
        <div className="relative">
          <span className="material-symbols-outlined absolute left-md top-1/2 -translate-y-1/2 text-outline text-[20px]">
            lock
          </span>
          <input
            className="w-full pl-[48px] pr-md py-md bg-surface-container-low border border-outline-variant rounded-lg focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md text-body-md"
            id="password"
            name="password"
            placeholder="••••••••"
            required
            type="password"
          />
        </div>
      </div>
      <button
        className="w-full py-md bg-primary-container text-on-primary font-headline-md text-headline-md rounded-lg shadow-md active:scale-[0.98] transition-all hover:bg-primary duration-200 disabled:opacity-60"
        type="submit"
        disabled={pending}
      >
        {pending ? "Connexion..." : "Se connecter"}
      </button>
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

export default function ConnexionPage() {
  return (
    <main className="flex-grow flex items-center justify-center px-gutter py-xl pt-24 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full -z-10 opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary-container blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-secondary-container blur-[120px]"></div>
      </div>
      <div className="w-full max-w-[440px]">
        <div className="mb-lg text-center">
          <h1 className="font-headline-xl text-headline-xl text-primary tracking-tighter italic mb-sm">
            Le Plat Béjaïa
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">
            Bon retour ! La saveur locale vous attend.
          </p>
        </div>
        <div className="bg-surface-container-lowest rounded-xl p-lg md:p-xl soft-shadow hover-shadow transition-all duration-300 border border-outline-variant/30">
          <Suspense fallback={null}>
            <ConnexionForm />
          </Suspense>
          <div className="mt-xl text-center text-sm text-on-surface-variant">
            Pas encore de compte ?{" "}
            <Link
              className="text-primary font-label-bold hover:underline"
              href="/inscription"
            >
              Créer un compte
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
