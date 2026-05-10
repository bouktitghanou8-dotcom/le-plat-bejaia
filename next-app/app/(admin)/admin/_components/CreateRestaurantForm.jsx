"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import ImageUploadField from "@/components/forms/ImageUploadField";

export default function CreateRestaurantForm() {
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
    const res = await fetch("/api/admin/restaurants", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        category: fd.get("category") || null,
        description: fd.get("description") || null,
        delivery_fee: Number(fd.get("delivery_fee") || 0),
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
    setSuccess("Restaurant ajouté.");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-md">
      <div className="grid md:grid-cols-3 gap-md">
        <div>
          <label htmlFor="r-name" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Nom du restaurant
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              storefront
            </span>
            <input
              id="r-name"
              name="name"
              required
              placeholder="Ex: Tamazight Saveurs"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="r-category" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Catégorie
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              category
            </span>
            <input
              id="r-category"
              name="category"
              placeholder="Pizza, Kabyle, Burger…"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
        <div>
          <label htmlFor="r-fee" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
            Frais de livraison (DA)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
              delivery_dining
            </span>
            <input
              id="r-fee"
              name="delivery_fee"
              type="number"
              step="0.01"
              min="0"
              defaultValue="0"
              placeholder="0"
              className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
            />
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="r-desc" className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
          Description
        </label>
        <textarea
          id="r-desc"
          name="description"
          rows={2}
          placeholder="Une courte présentation du restaurant…"
          className="w-full bg-surface-container-low border border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
        />
      </div>

      <div>
        <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
          Photo du restaurant (optionnelle)
        </label>
        <ImageUploadField
          id="restaurant-image"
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
          {pending ? "hourglass_top" : "add_business"}
        </span>
        {pending ? "Création…" : "Ajouter le restaurant"}
      </button>
    </form>
  );
}
