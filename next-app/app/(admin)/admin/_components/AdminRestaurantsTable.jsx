"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ImageUploadField from "@/components/forms/ImageUploadField";

export default function AdminRestaurantsTable({ initial }) {
  const [rows, setRows] = useState(initial);
  const [editingId, setEditingId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const router = useRouter();

  useEffect(() => {
    setRows(initial);
  }, [initial]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (activeFilter === "active" && !r.is_active) return false;
      if (activeFilter === "inactive" && r.is_active) return false;
      if (!q) return true;
      const haystack = `${r.id} ${r.name || ""} ${r.category || ""} ${r.description || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search, activeFilter]);

  async function save(id, patch) {
    setBusyId(id);
    const res = await fetch(`/api/admin/restaurants/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setRows((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...patch } : r))
      );
      setEditingId(null);
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.message || "Erreur");
    }
    setBusyId(null);
  }

  async function toggleActive(r) {
    await save(r.id, {
      name: r.name,
      category: r.category,
      description: r.description,
      delivery_fee: r.delivery_fee,
      image_url: r.image_url,
      is_active: r.is_active ? 0 : 1,
    });
  }

  async function remove(r) {
    if (
      !window.confirm(
        `Supprimer « ${r.name} » ? Cette action efface aussi son menu, ses commandes et ses avis.`
      )
    ) {
      return;
    }
    setBusyId(r.id);
    const res = await fetch(`/api/admin/restaurants/${r.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setRows((prev) => prev.filter((x) => x.id !== r.id));
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.message || "Suppression impossible.");
    }
    setBusyId(null);
  }

  if (rows.length === 0) {
    return <p className="text-on-surface-variant text-body-md">Aucun restaurant.</p>;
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
            placeholder="Rechercher par nom, catégorie, description, id…"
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
          value={activeFilter}
          onChange={(e) => setActiveFilter(e.target.value)}
          className="bg-surface-container-low border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
        >
          <option value="all">Tous</option>
          <option value="active">Actifs uniquement</option>
          <option value="inactive">Inactifs uniquement</option>
        </select>
      </div>
      <p className="text-label-sm text-on-surface-variant">
        {filteredRows.length === rows.length
          ? `${rows.length} restaurant${rows.length > 1 ? "s" : ""}`
          : `${filteredRows.length} sur ${rows.length} restaurant${rows.length > 1 ? "s" : ""}`}
      </p>
      {filteredRows.length === 0 ? (
        <p className="text-on-surface-variant text-body-md py-md">
          Aucun résultat ne correspond à votre recherche.
        </p>
      ) : (
        <ul className="space-y-sm">
          {filteredRows.map((r) =>
            editingId === r.id ? (
              <li key={r.id}>
                <RestaurantEditRow
                  row={r}
                  pending={busyId === r.id}
                  onCancel={() => setEditingId(null)}
                  onSave={(patch) => save(r.id, patch)}
                />
              </li>
            ) : (
              <li
                key={r.id}
                className={`bg-surface-container-lowest border border-surface-variant rounded-xl p-md flex items-start gap-md hover:shadow-sm transition-shadow ${
                  !r.is_active ? "opacity-70" : ""
                }`}
              >
                <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-primary-container/10 flex items-center justify-center">
                  {r.image_url ? (
                    <img
                      src={r.image_url}
                      alt={r.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="material-symbols-outlined text-primary-container" style={{ fontSize: 28 }}>
                      storefront
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-md flex-wrap">
                    <div className="min-w-0">
                      <p className="font-label-bold flex items-center gap-sm flex-wrap">
                        <span className="truncate">{r.name}</span>
                        <span
                          className={`inline-flex items-center gap-xs px-md py-[2px] rounded-full font-label-bold text-label-sm ${
                            r.is_active
                              ? "bg-green-100 text-green-800"
                              : "bg-error-container text-on-error-container"
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${r.is_active ? "bg-green-500" : "bg-error"}`} />
                          {r.is_active ? "Actif" : "Inactif"}
                        </span>
                      </p>
                      <p className="text-label-sm text-on-surface-variant">
                        #{r.id} · {r.category || "Sans catégorie"} · Livraison {Number(r.delivery_fee) === 0 ? "gratuite" : `${Number(r.delivery_fee).toLocaleString()} DA`}
                      </p>
                      {r.description && (
                        <p className="text-label-sm text-on-surface-variant mt-xs line-clamp-2">
                          {r.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-sm flex-wrap mt-sm">
                    <button
                      type="button"
                      onClick={() => toggleActive(r)}
                      disabled={busyId === r.id}
                      className="inline-flex items-center gap-xs px-md py-1 border border-outline-variant rounded-lg text-label-sm font-label-bold hover:bg-surface-container-low transition-colors disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                        {r.is_active ? "visibility_off" : "visibility"}
                      </span>
                      {r.is_active ? "Désactiver" : "Activer"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(r.id)}
                      disabled={busyId === r.id}
                      className="inline-flex items-center gap-xs px-md py-1 border border-outline-variant rounded-lg text-label-sm font-label-bold hover:bg-surface-container-low transition-colors disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(r)}
                      disabled={busyId === r.id}
                      className="inline-flex items-center gap-xs px-md py-1 border border-error text-error rounded-lg text-label-sm font-label-bold hover:bg-error hover:text-white transition-all active:scale-95 disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                        {busyId === r.id ? "hourglass_top" : "delete"}
                      </span>
                      Supprimer
                    </button>
                  </div>
                </div>
              </li>
            )
          )}
        </ul>
      )}
    </div>
  );
}

function RestaurantEditRow({ row, onCancel, onSave, pending }) {
  const [name, setName] = useState(row.name || "");
  const [category, setCategory] = useState(row.category || "");
  const [description, setDescription] = useState(row.description || "");
  const [deliveryFee, setDeliveryFee] = useState(row.delivery_fee ?? 0);
  const [imageUrl, setImageUrl] = useState(row.image_url || "");
  const [isActive, setIsActive] = useState(!!row.is_active);

  function submit(e) {
    e.preventDefault();
    onSave({
      name,
      category: category || null,
      description: description || null,
      delivery_fee: Number(deliveryFee || 0),
      image_url: imageUrl || null,
      is_active: isActive ? 1 : 0,
    });
  }

  return (
    <form
      onSubmit={submit}
      className="bg-primary-fixed/20 border border-primary-container/30 rounded-xl p-md grid md:grid-cols-2 gap-md"
    >
      <div>
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">Nom</label>
        <input
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">Catégorie</label>
        <input
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        />
      </div>
      <div>
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">Frais de livraison (DA)</label>
        <input
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
          type="number"
          step="0.01"
          min="0"
          value={deliveryFee}
          onChange={(e) => setDeliveryFee(e.target.value)}
        />
      </div>
      <div className="md:row-span-2">
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">Photo</label>
        <ImageUploadField
          id={`restaurant-edit-${row.id}-image`}
          label="URL ou charger une photo"
          value={imageUrl}
          onChange={setImageUrl}
        />
      </div>
      <div>
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">Description</label>
        <textarea
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <label className="md:col-span-2 flex items-center gap-sm font-label-bold text-on-surface-variant">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="w-4 h-4"
        />
        Actif (visible par les clients)
      </label>
      <div className="md:col-span-2 flex flex-col-reverse sm:flex-row gap-sm">
        <button
          type="button"
          onClick={onCancel}
          disabled={pending}
          className="flex-1 px-lg py-md border border-outline-variant rounded-xl font-label-bold hover:bg-surface-container-low transition-all disabled:opacity-50"
        >
          Annuler
        </button>
        <button
          type="submit"
          disabled={pending}
          className="flex-1 inline-flex items-center justify-center gap-sm px-lg py-md bg-primary-container text-white rounded-xl font-label-bold hover:bg-primary transition-all active:scale-95 shadow-md disabled:opacity-60"
        >
          <span className="material-symbols-outlined">{pending ? "hourglass_top" : "save"}</span>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>
    </form>
  );
}
