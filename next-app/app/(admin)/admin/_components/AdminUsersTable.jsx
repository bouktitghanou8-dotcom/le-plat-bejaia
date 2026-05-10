"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

const ROLES = ["admin", "restaurateur", "client"];
const ROLE_FILTER_OPTIONS = [
  { value: "all", label: "Tous les rôles" },
  { value: "admin", label: "Admins" },
  { value: "restaurateur", label: "Restaurateurs" },
  { value: "client", label: "Clients" },
];

const ROLE_BADGE = {
  admin: "bg-secondary-container text-on-secondary-container",
  restaurateur: "bg-primary-container text-white",
  client: "bg-tertiary-container/30 text-tertiary",
};

const ROLE_LABEL = {
  admin: "Admin",
  restaurateur: "Restaurateur",
  client: "Client",
};

function getInitial(name) {
  return (name || "?").trim().charAt(0).toUpperCase();
}

export default function AdminUsersTable({
  initial,
  restaurants = [],
  currentUserId = null,
}) {
  const [rows, setRows] = useState(initial);
  const [pendingFor, setPendingFor] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const router = useRouter();

  useEffect(() => {
    setRows(initial);
  }, [initial]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      const haystack = `${u.id} ${u.name || ""} ${u.email || ""} ${u.phone || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search, roleFilter]);

  async function patchRole(id, role, restaurantId) {
    setBusyId(id);
    const res = await fetch(`/api/admin/users/${id}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, restaurantId }),
    });
    if (res.ok) {
      setRows((prev) =>
        prev.map((u) =>
          u.id === id ? { ...u, role, restaurant_id: restaurantId } : u
        )
      );
      setPendingFor(null);
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.message || "Erreur");
    }
    setBusyId(null);
  }

  async function remove(u) {
    if (!window.confirm(`Supprimer le compte de « ${u.name} » ?\nCette action est irréversible.`)) return;
    setBusyId(u.id);
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    if (res.ok) {
      setRows((prev) => prev.filter((x) => x.id !== u.id));
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.message || "Suppression impossible.");
    }
    setBusyId(null);
  }

  function onRoleChange(user, newRole) {
    if (newRole === user.role) return;
    if (newRole === "restaurateur") {
      setPendingFor(user.id);
    } else {
      patchRole(user.id, newRole, null);
    }
  }

  if (rows.length === 0) {
    return (
      <p className="text-on-surface-variant text-body-md">Aucun utilisateur.</p>
    );
  }

  return (
    <div className="space-y-md">
      <div className="flex flex-col sm:flex-row gap-sm">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom, email, téléphone, id…"
            className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Effacer"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 20 }}>close</span>
            </button>
          )}
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-surface-container-low border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
        >
          {ROLE_FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <p className="text-label-sm text-on-surface-variant">
        {filteredRows.length === rows.length
          ? `${rows.length} utilisateur${rows.length > 1 ? "s" : ""}`
          : `${filteredRows.length} sur ${rows.length} utilisateur${rows.length > 1 ? "s" : ""}`}
      </p>
      {filteredRows.length === 0 ? (
        <p className="text-on-surface-variant text-body-md py-md">
          Aucun résultat ne correspond à votre recherche.
        </p>
      ) : (
        <ul className="space-y-sm">
          {filteredRows.map((u) => {
        const isPending = pendingFor === u.id;
        const isBusy = busyId === u.id;
        const isSelf = Number(currentUserId) === Number(u.id);
        const isSuperAdmin = Number(u.id) === 1;
        const canDelete = !isSelf && !isSuperAdmin;
        const badge = ROLE_BADGE[u.role] || "bg-surface-container-high text-on-surface-variant";
        return (
          <li
            key={u.id}
            className="bg-surface-container-lowest border border-surface-variant rounded-xl px-md py-sm flex flex-col md:flex-row md:items-center justify-between gap-md hover:shadow-sm transition-shadow"
          >
            <div className="flex items-center gap-sm min-w-0">
              <div className="shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-headline-md text-headline-md shadow-sm">
                {getInitial(u.name)}
              </div>
              <div className="min-w-0">
                <p className="font-label-bold flex items-center gap-sm flex-wrap">
                  <span className="truncate">{u.name}</span>
                  <span
                    className={`inline-flex items-center px-md py-[2px] rounded-full font-label-bold text-label-sm ${badge}`}
                  >
                    {ROLE_LABEL[u.role] || u.role}
                  </span>
                  {isSelf && (
                    <span className="text-label-sm text-on-surface-variant font-label-bold">
                      (vous)
                    </span>
                  )}
                  {isSuperAdmin && (
                    <span className="inline-flex items-center gap-xs text-label-sm font-label-bold text-primary">
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                        shield_person
                      </span>
                      Super Admin
                    </span>
                  )}
                </p>
                <p className="text-label-sm text-on-surface-variant truncate">
                  #{u.id} · {u.email}
                  {u.restaurant_id ? ` · resto #${u.restaurant_id}` : ""}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-sm flex-wrap justify-end">
              <select
                value={isPending ? "restaurateur" : u.role}
                onChange={(e) => onRoleChange(u, e.target.value)}
                disabled={isBusy || isSelf}
                className="bg-surface-container-low border border-outline-variant rounded-lg px-md py-2 text-label-sm focus:ring-2 focus:ring-primary-container focus:border-primary outline-none disabled:opacity-60"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </option>
                ))}
              </select>
              {isPending && (
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const rid = Number(e.target.value);
                    if (rid) patchRole(u.id, "restaurateur", rid);
                  }}
                  className="bg-surface-container-low border border-outline-variant rounded-lg px-md py-2 text-label-sm focus:ring-2 focus:ring-primary-container focus:border-primary outline-none"
                >
                  <option value="">Choisir restaurant…</option>
                  {restaurants.map((r) => (
                    <option key={r.id} value={r.id}>
                      #{r.id} · {r.name}
                    </option>
                  ))}
                </select>
              )}
              {isPending && (
                <button
                  type="button"
                  onClick={() => setPendingFor(null)}
                  className="px-md py-2 border border-outline-variant rounded-lg text-label-sm font-label-bold hover:bg-surface-container-low transition-colors"
                >
                  Annuler
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  onClick={() => remove(u)}
                  disabled={isBusy}
                  title="Supprimer ce compte"
                  className="inline-flex items-center gap-xs px-md py-2 border border-error text-error rounded-lg text-label-sm font-label-bold hover:bg-error hover:text-white transition-all active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                    {isBusy ? "hourglass_top" : "delete"}
                  </span>
                  {isBusy ? "Suppression…" : "Supprimer"}
                </button>
              )}
            </div>
          </li>
        );
      })}
        </ul>
      )}
    </div>
  );
}
