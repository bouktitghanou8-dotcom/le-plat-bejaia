"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ImageUploadField from "@/components/forms/ImageUploadField";

export default function CreateMenuItemForm() {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [pending, setPending] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const fd = new FormData(e.currentTarget);
    setPending(true);
    const res = await fetch("/api/restaurant/menu-items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        price: Number(fd.get("price")),
        category: fd.get("category"),
        description: fd.get("description") || null,
        image_url: imageUrl || null,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.message || "Erreur lors de la création.");
      setPending(false);
      return;
    }
    e.target.reset();
    setImageUrl("");
    setPending(false);
    setSuccess("Plat ajouté au menu.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-md">
      <div className="grid md:grid-cols-2 gap-md">
        <div>
          <label htmlFor="mi-name" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Nom du plat
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              restaurant
            </span>
            <input
              id="mi-name"
              name="name"
              required
              placeholder="Ex: Couscous Royal"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="mi-price" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Prix (DA)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              payments
            </span>
            <input
              id="mi-price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              required
              placeholder="900"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="mi-category" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Catégorie
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              category
            </span>
            <select
              id="mi-category"
              name="category"
              required
              defaultValue="Plats principaux"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md appearance-none"
            >
              <option value="Plats principaux">Plats principaux</option>
              <option value="Pizza">Pizza</option>
              <option value="Sandwich">Sandwich</option>
              <option value="Entrées">Entrées</option>
              <option value="Desserts">Desserts</option>
              <option value="Boissons">Boissons</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="mi-desc" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Description (optionnelle)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              description
            </span>
            <input
              id="mi-desc"
              name="description"
              placeholder="Couscous traditionnel kabyle"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
      </div>

      <div>
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
          Photo du plat (optionnelle)
        </label>
        <ImageUploadField
          id="menu-item-image"
          label="URL ou charger une photo"
          value={imageUrl}
          onChange={setImageUrl}
        />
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
          {pending ? "hourglass_top" : "add_circle"}
        </span>
        {pending ? "Création…" : "Ajouter au menu"}
      </button>
    </form>
  );
}
