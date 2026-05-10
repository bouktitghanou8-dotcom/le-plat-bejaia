"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import ImageUploadField from "@/components/forms/ImageUploadField";

const CATEGORIES = [
  "Plats principaux",
  "Pizza",
  "Sandwich",
  "Entrées",
  "Desserts",
  "Boissons",
];

const CATEGORY_FILTER_OPTIONS = [
  { value: "all", label: "Toutes les catégories" },
  ...CATEGORIES.map((c) => ({ value: c, label: c })),
];

export default function MenuItemsList({ initial }) {
  const [items, setItems] = useState(initial);
  const [editingId, setEditingId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const router = useRouter();

  useEffect(() => {
    setItems(initial);
  }, [initial]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((m) => {
      if (categoryFilter !== "all" && m.category !== categoryFilter) return false;
      if (!q) return true;
      const haystack = `${m.id} ${m.name || ""} ${m.description || ""} ${m.category || ""}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [items, search, categoryFilter]);

  async function save(id, patch) {
    setBusyId(id);
    const res = await fetch(`/api/restaurant/menu-items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setItems((prev) =>
        prev.map((m) => (m.id === id ? { ...m, ...patch } : m))
      );
      setEditingId(null);
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.message || "Erreur");
    }
    setBusyId(null);
  }

  async function toggleAvailability(it) {
    await save(it.id, {
      name: it.name,
      description: it.description,
      price: Number(it.price),
      category: it.category,
      image_url: it.image_url,
      is_available: !it.is_available,
    });
  }

  async function remove(it) {
    if (!window.confirm(`Supprimer définitivement « ${it.name} » ?`)) return;
    setBusyId(it.id);
    const res = await fetch(`/api/restaurant/menu-items/${it.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setItems((prev) => prev.filter((m) => m.id !== it.id));
      router.refresh();
    } else {
      const data = await res.json().catch(() => ({}));
      alert(data.message || "Suppression impossible.");
    }
    setBusyId(null);
  }

  if (items.length === 0) {
    return (
      <div className="text-center py-lg">
        <div className="w-16 h-16 mx-auto rounded-full bg-primary-container/10 flex items-center justify-center">
          <span className="material-symbols-outlined text-primary-container" style={{ fontSize: 36 }}>
            restaurant_menu
          </span>
        </div>
        <p className="font-label-bold text-on-surface mt-md">
          Aucun plat dans le menu
        </p>
        <p className="text-label-sm text-on-surface-variant">
          Utilisez le formulaire ci-dessus pour ajouter votre premier plat.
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
            placeholder="Rechercher un plat…"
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
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-surface-container-low border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
        >
          {CATEGORY_FILTER_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>
      <p className="text-label-sm text-on-surface-variant">
        {filteredItems.length === items.length
          ? `${items.length} plat${items.length > 1 ? "s" : ""}`
          : `${filteredItems.length} sur ${items.length} plat${items.length > 1 ? "s" : ""}`}
      </p>

      {filteredItems.length === 0 ? (
        <p className="text-on-surface-variant text-body-md py-md">
          Aucun résultat ne correspond à votre recherche.
        </p>
      ) : (
        <ul className="space-y-sm">
          {filteredItems.map((m) =>
            editingId === m.id ? (
              <li key={m.id}>
                <MenuItemEditRow
                  row={m}
                  pending={busyId === m.id}
                  onCancel={() => setEditingId(null)}
                  onSave={(patch) => save(m.id, patch)}
                />
              </li>
            ) : (
              <li
                key={m.id}
                className={`bg-surface-container-lowest border border-surface-variant rounded-xl p-md flex items-start gap-md hover:shadow-sm transition-shadow ${
                  !m.is_available ? "opacity-70" : ""
                }`}
              >
                <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-primary-container/10 flex items-center justify-center">
                  {m.image_url ? (
                    <img
                      src={m.image_url}
                      alt={m.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <span className="material-symbols-outlined text-primary-container" style={{ fontSize: 28 }}>
                      restaurant
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-md flex-wrap">
                    <div className="min-w-0">
                      <p className="font-label-bold flex items-center gap-sm flex-wrap">
                        <span className="truncate">{m.name}</span>
                        <span
                          className={`inline-flex items-center px-md py-[2px] rounded-full font-label-bold text-label-sm ${
                            m.is_available
                              ? "bg-green-100 text-green-800"
                              : "bg-error-container text-on-error-container"
                          }`}
                        >
                          {m.is_available ? "Disponible" : "Indisponible"}
                        </span>
                      </p>
                      <p className="text-label-sm text-on-surface-variant">
                        #{m.id} · {m.category}
                      </p>
                      {m.description && (
                        <p className="text-label-sm text-on-surface-variant mt-xs line-clamp-2">
                          {m.description}
                        </p>
                      )}
                    </div>
                    <p className="font-headline-md text-headline-md text-primary shrink-0">
                      {Number(m.price).toLocaleString()} DA
                    </p>
                  </div>
                  <div className="flex items-center gap-sm flex-wrap mt-sm">
                    <button
                      type="button"
                      onClick={() => toggleAvailability(m)}
                      disabled={busyId === m.id}
                      className="inline-flex items-center gap-xs px-md py-1 border border-outline-variant rounded-lg text-label-sm font-label-bold hover:bg-surface-container-low transition-colors disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                        {m.is_available ? "visibility_off" : "visibility"}
                      </span>
                      {m.is_available ? "Désactiver" : "Activer"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(m.id)}
                      disabled={busyId === m.id}
                      className="inline-flex items-center gap-xs px-md py-1 border border-outline-variant rounded-lg text-label-sm font-label-bold hover:bg-surface-container-low transition-colors disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>edit</span>
                      Modifier
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(m)}
                      disabled={busyId === m.id}
                      className="inline-flex items-center gap-xs px-md py-1 border border-error text-error rounded-lg text-label-sm font-label-bold hover:bg-error hover:text-white transition-all active:scale-95 disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>
                        {busyId === m.id ? "hourglass_top" : "delete"}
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

function MenuItemEditRow({ row, onCancel, onSave, pending }) {
  const [name, setName] = useState(row.name || "");
  const [description, setDescription] = useState(row.description || "");
  const [price, setPrice] = useState(row.price ?? 0);
  const [category, setCategory] = useState(row.category || "Plats principaux");
  const [imageUrl, setImageUrl] = useState(row.image_url || "");
  const [isAvailable, setIsAvailable] = useState(!!row.is_available);

  function submit(e) {
    e.preventDefault();
    onSave({
      name,
      description: description || null,
      price: Number(price || 0),
      category,
      image_url: imageUrl || null,
      is_available: isAvailable,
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
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">Prix (DA)</label>
        <input
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
          type="number"
          step="0.01"
          min="0"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
        />
      </div>
      <div>
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">Catégorie</label>
        <select
          className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-md py-2 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none font-body-md"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>
      <div className="md:row-span-2">
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">Photo</label>
        <ImageUploadField
          id={`menu-item-edit-${row.id}-image`}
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
          checked={isAvailable}
          onChange={(e) => setIsAvailable(e.target.checked)}
          className="w-4 h-4"
        />
        Disponible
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
