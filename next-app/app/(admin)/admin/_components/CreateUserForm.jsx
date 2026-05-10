"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const ROLE_OPTIONS = [
  { value: "client", label: "Client" },
  { value: "restaurateur", label: "Restaurateur" },
  { value: "admin", label: "Administrateur" },
];

export default function CreateUserForm({ restaurants }) {
  const router = useRouter();
  const [role, setRole] = useState("client");
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const fd = new FormData(e.currentTarget);
    const restaurantId = fd.get("restaurantId")
      ? Number(fd.get("restaurantId"))
      : null;
    setPending(true);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        email: fd.get("email"),
        phone: fd.get("phone") || null,
        password: fd.get("password"),
        role,
        restaurantId: role === "restaurateur" ? restaurantId : null,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Erreur lors de la création.");
      setPending(false);
      return;
    }
    e.target.reset();
    setRole("client");
    setPending(false);
    setSuccess("Utilisateur créé.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-md">
      <div className="grid md:grid-cols-2 gap-md">
        <div>
          <label htmlFor="u-name" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Nom complet
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              badge
            </span>
            <input
              id="u-name"
              name="name"
              required
              placeholder="Karim Belhadj"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="u-email" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Email
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              mail
            </span>
            <input
              id="u-email"
              name="email"
              type="email"
              required
              placeholder="karim@exemple.dz"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="u-phone" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Téléphone (optionnel)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              call
            </span>
            <input
              id="u-phone"
              name="phone"
              type="tel"
              placeholder="0555 12 34 56"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="u-password" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Mot de passe initial
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              key
            </span>
            <input
              id="u-password"
              name="password"
              type="text"
              required
              minLength={6}
              placeholder="Min. 6 caractères"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="u-role" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Rôle
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              shield_person
            </span>
            <select
              id="u-role"
              name="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              required
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md appearance-none"
            >
              {ROLE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="u-resto" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Restaurant lié
          </label>
          <div className="relative">
            <span className={`absolute left-3 top-1/2 -translate-y-1/2 material-symbols-outlined ${role === "restaurateur" ? "text-on-surface-variant" : "text-on-surface-variant/40"}`} style={{ fontSize: 20 }}>
              storefront
            </span>
            <select
              id="u-resto"
              name="restaurantId"
              disabled={role !== "restaurateur"}
              required={role === "restaurateur"}
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md appearance-none disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">
                {role === "restaurateur" ? "Choisir un restaurant…" : "Réservé au rôle restaurateur"}
              </option>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  #{r.id} · {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {success && (
        <div className="flex items-center gap-sm bg-green-50 border border-green-200 text-green-800 rounded-lg px-md py-sm" role="status">
          <span className="material-symbols-outlined">check_circle</span>
          <span className="font-label-bold text-label-sm">{success}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-sm bg-error-container border border-error/20 text-on-error-container rounded-lg px-md py-sm" role="alert">
          <span className="material-symbols-outlined">error</span>
          <span className="font-label-bold text-label-sm">{error}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-sm px-lg py-md bg-primary-container text-white rounded-xl font-label-bold hover:bg-primary transition-all active:scale-95 shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
      >
        <span className="material-symbols-outlined">
          {pending ? "hourglass_top" : "person_add"}
        </span>
        {pending ? "Création…" : "Créer l'utilisateur"}
      </button>
    </form>
  );
}
