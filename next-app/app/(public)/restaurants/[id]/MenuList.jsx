"use client";

import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";

function normalizeCategory(cat) {
  const c = String(cat || "").toLowerCase();
  if (c.includes("entrée") || c.includes("entree")) return "entrees";
  if (c.includes("boisson")) return "boissons";
  if (c.includes("dessert")) return "desserts";
  return "plats";
}

const SECTIONS = [
  { key: "entrees", label: "Entrées" },
  { key: "plats", label: "Plats principaux" },
  { key: "desserts", label: "Desserts" },
  { key: "boissons", label: "Boissons" },
];

export default function MenuList({ items, restaurantId }) {
  const [toast, setToast] = useState(null);

  const cart = useCart();

  function handleAdd(it) {
    cart.add({
      name: it.name,
      price: Number(it.price) || 0,
      qty: 1,
      menuItemId: it.id,
      restaurantId: restaurantId,
      image_url: it.image_url || null,
      category: it.category || null,
    });
    setToast(`«${it.name}» ajouté au panier`);
    setTimeout(() => setToast(null), 2000);
  }

  const grouped = { entrees: [], plats: [], desserts: [], boissons: [] };
  items.forEach((m) => grouped[normalizeCategory(m.category)].push(m));

  return (
    <div className="relative">
      <nav className="flex flex-wrap gap-md mb-lg">
        {SECTIONS.map((s) => (
          <a
            key={s.key}
            href={`#section-${s.key}`}
            className="px-md py-2 rounded-full bg-white border border-surface-variant hover:border-primary text-label-bold"
          >
            {s.label} ({grouped[s.key].length})
          </a>
        ))}
      </nav>
      {SECTIONS.map((s) => (
        <section key={s.key} id={`section-${s.key}`} className="mb-xl">
          <h2 className="font-headline-md text-headline-md mb-md">
            {s.label}
          </h2>
          {grouped[s.key].length === 0 ? (
            <p className="text-on-surface-variant">
              Aucun article disponible.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-md">
              {grouped[s.key].map((it) => (
                <article
                  key={it.id}
                  className="bg-white rounded-xl overflow-hidden soft-shadow border border-gray-100"
                >
                  <div className="h-40 overflow-hidden bg-gray-100 flex items-center justify-center">
                    {it.image_url ? (
                      <img
                        src={it.image_url}
                        alt={it.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span
                        className="material-symbols-outlined text-gray-300"
                        style={{ fontSize: 48 }}
                      >
                        restaurant
                      </span>
                    )}
                  </div>
                  <div className="p-md">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-headline-md text-[18px]">
                        {it.name}
                      </h3>
                      <span className="font-label-bold text-orange-600">
                        {Number(it.price).toLocaleString()} DA
                      </span>
                    </div>
                    <p className="text-gray-500 font-body-md text-sm line-clamp-2 mb-md">
                      {it.description || "Description non disponible."}
                    </p>
                    <button
                      onClick={() => handleAdd(it)}
                      disabled={!it.is_available}
                      className="w-full bg-primary hover:bg-primary-container text-white py-2 rounded-lg font-label-bold disabled:opacity-50"
                    >
                      {it.is_available ? "Ajouter" : "Indisponible"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ))}
      {toast && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 bg-primary text-white px-lg py-md rounded-xl shadow-xl z-50">
          {toast}
        </div>
      )}
    </div>
  );
}
