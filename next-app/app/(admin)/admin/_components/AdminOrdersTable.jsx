"use client";
import { useMemo, useState } from "react";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "Tous les statuts" },
  { value: "pending", label: "En attente" },
  { value: "confirmed", label: "Confirmées" },
  { value: "preparing", label: "En préparation" },
  { value: "on_the_way", label: "En livraison" },
  { value: "delivered", label: "Livrées" },
  { value: "cancelled", label: "Annulées" },
];

export default function AdminOrdersTable({ initial }) {
  const rows = initial;
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = `${o.id} ${o.client_name || ""} ${o.restaurant_name || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search, statusFilter]);

  if (rows.length === 0) {
    return <p className="text-on-surface-variant text-body-md">Aucune commande.</p>;
  }

  return (
    <div className="space-y-md">
      <p className="text-label-sm italic text-on-surface-variant">
        Lecture seule — le suivi des commandes est géré par le restaurateur.
      </p>
      <div className="flex flex-col sm:flex-row gap-sm">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
            search
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par id, client, restaurant…"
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-surface-container-low border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
        >
          {STATUS_FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <p className="text-label-sm text-on-surface-variant">
        {filteredRows.length === rows.length
          ? `${rows.length} commande${rows.length > 1 ? "s" : ""}`
          : `${filteredRows.length} sur ${rows.length} commande${rows.length > 1 ? "s" : ""}`}
      </p>
      {filteredRows.length === 0 ? (
        <p className="text-on-surface-variant text-body-md py-md">
          Aucun résultat ne correspond à votre recherche.
        </p>
      ) : (
        <div className="space-y-2">
          {filteredRows.map((o) => (
            <div
              key={o.id}
              className="border border-surface-variant rounded-xl p-3 flex items-center justify-between gap-md bg-surface-container-lowest hover:shadow-sm transition-shadow"
            >
              <div>
                <p className="font-label-bold">
                  #{o.id} — {o.client_name}
                </p>
                <p className="text-label-sm text-on-surface-variant">
                  {o.restaurant_name} • {Number(o.total_amount).toLocaleString()} DA
                </p>
              </div>
              <div className="flex items-center gap-2">
                <OrderStatusBadge status={o.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
