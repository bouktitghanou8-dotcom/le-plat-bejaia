"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { OrderStatusBadge } from "@/components/ui/OrderStatusBadge";

const STATUSES = [
  { value: "pending", label: "En attente" },
  { value: "confirmed", label: "Confirmée" },
  { value: "preparing", label: "En préparation" },
  { value: "on_the_way", label: "En livraison" },
  { value: "delivered", label: "Livrée" },
  { value: "cancelled", label: "Annulée" },
];

const STATUS_FILTER_OPTIONS = [
  { value: "all", label: "Tous les statuts" },
  { value: "active", label: "À traiter" },
  ...STATUSES,
];

const ACTIVE_STATUSES = new Set(["pending", "confirmed", "preparing", "on_the_way"]);

function getInitial(name) {
  return (name || "?").trim().charAt(0).toUpperCase();
}

function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RestaurantOrdersTable({ initial }) {
  const [rows, setRows] = useState(initial);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const router = useRouter();

  useEffect(() => {
    setRows(initial);
  }, [initial]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((o) => {
      if (statusFilter === "active") {
        if (!ACTIVE_STATUSES.has(o.status)) return false;
      } else if (statusFilter !== "all" && o.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = `${o.id} ${o.client_name || ""} ${o.client_phone || ""} ${o.delivery_address || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search, statusFilter]);

  async function changeStatus(id, status) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/restaurant/orders/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setRows((prev) =>
          prev.map((r) => (r.id === id ? { ...r, status } : r))
        );
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.message || "Erreur lors du changement de statut.");
      }
    } finally {
      setBusyId(null);
    }
  }

  if (rows.length === 0) {
    return (
      <div className="text-center py-lg">
        <div className="w-16 h-16 mx-auto rounded-full bg-primary-container/10 flex items-center justify-center">
          <span className="material-symbols-outlined text-primary-container" style={{ fontSize: 36 }}>
            receipt_long
          </span>
        </div>
        <p className="font-label-bold text-on-surface mt-md">Aucune commande</p>
        <p className="text-label-sm text-on-surface-variant">
          Les commandes des clients apparaîtront ici.
        </p>
      </div>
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
            placeholder="Rechercher par client, téléphone, adresse…"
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
          {STATUS_FILTER_OPTIONS.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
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
        <ul className="space-y-sm">
          {filteredRows.map((o) => {
            const isTerminal = o.status === "delivered" || o.status === "cancelled";
            const cancelLocked = o.status === "on_the_way" || o.status === "delivered";
            const isBusy = busyId === o.id;
            return (
              <li
                key={o.id}
                className="bg-surface-container-lowest border border-surface-variant rounded-xl p-md flex flex-col md:flex-row md:items-start gap-md hover:shadow-sm transition-shadow"
              >
                <div className="shrink-0 w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary-container text-white flex items-center justify-center font-headline-md text-headline-md shadow-sm">
                  {getInitial(o.client_name)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-md flex-wrap">
                    <div className="min-w-0">
                      <p className="font-label-bold flex items-center gap-sm flex-wrap">
                        <span>Commande #{o.id}</span>
                        <span className="text-on-surface-variant">·</span>
                        <span className="truncate">{o.client_name}</span>
                      </p>
                      <p className="text-label-sm text-on-surface-variant mt-xs flex items-center gap-md flex-wrap">
                        <span className="inline-flex items-center gap-xs">
                          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>schedule</span>
                          {formatDateTime(o.created_at)}
                        </span>
                        <span className="inline-flex items-center gap-xs">
                          <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                            {o.payment_method === "card" ? "credit_card" : "payments"}
                          </span>
                          {o.payment_method === "card" ? "Carte" : "Espèces"}
                        </span>
                        {o.client_phone && (
                          <span className="inline-flex items-center gap-xs">
                            <span className="material-symbols-outlined" style={{ fontSize: 14 }}>call</span>
                            {o.client_phone}
                          </span>
                        )}
                      </p>
                      <p className="text-label-sm text-on-surface-variant mt-xs inline-flex items-start gap-xs">
                        <span className="material-symbols-outlined" style={{ fontSize: 14 }}>location_on</span>
                        <span className="truncate">
                          {o.delivery_address || "Adresse non définie"}
                        </span>
                      </p>
                    </div>
                    <p className="font-headline-md text-headline-md text-primary shrink-0">
                      {Number(o.total_amount).toLocaleString()} DA
                    </p>
                  </div>
                  <div className="flex items-center gap-sm flex-wrap mt-sm">
                    <OrderStatusBadge status={o.status} />
                    <select
                      aria-label={`Changer le statut de la commande #${o.id}`}
                      value={o.status}
                      disabled={isBusy || isTerminal}
                      onChange={(e) => changeStatus(o.id, e.target.value)}
                      className="bg-surface-container-low border border-outline-variant rounded-lg px-md py-1 text-label-sm focus:ring-2 focus:ring-primary-container focus:border-primary outline-none disabled:opacity-50"
                    >
                      {STATUSES.map((s) => (
                        <option
                          key={s.value}
                          value={s.value}
                          disabled={s.value === "cancelled" && cancelLocked}
                        >
                          {s.label}
                        </option>
                      ))}
                    </select>
                    {isBusy && (
                      <span className="inline-flex items-center gap-xs text-on-surface-variant text-label-sm">
                        <span className="material-symbols-outlined" style={{ fontSize: 16 }}>hourglass_top</span>
                        Mise à jour…
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
