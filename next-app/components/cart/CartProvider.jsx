"use client";
import { createContext, useContext, useEffect, useState } from "react";

const Ctx = createContext(null);
const KEY = "cartItems";

function keyOf(item) {
  if (item?.menuItemId != null && item?.restaurantId != null) {
    return `mid:${item.menuItemId}@${item.restaurantId}`;
  }
  return `name:${item?.name}`;
}

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [hydrated, setHydrated] = useState(false);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(raw)) setItems(raw);
    } catch {}
    setHydrated(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items, hydrated]);

  function add(item) {
    setItems((prev) => {
      const k = keyOf(item);
      const i = prev.findIndex((x) => keyOf(x) === k);
      if (i >= 0) {
        const next = [...prev];
        next[i] = {
          ...next[i],
          qty: next[i].qty + (item.qty ?? 1),
          price: item.price ?? next[i].price,
        };
        return next;
      }
      return [
        ...prev,
        {
          name: item.name,
          price: Number(item.price) || 0,
          qty: Number(item.qty) || 1,
          menuItemId: item.menuItemId,
          restaurantId: item.restaurantId,
          image_url: item.image_url || null,
          category: item.category || null,
        },
      ];
    });
  }

  function remove(item) {
    const k = keyOf(item);
    setItems((prev) => prev.filter((x) => keyOf(x) !== k));
  }

  function setQty(item, qty) {
    const k = keyOf(item);
    setItems((prev) =>
      prev.map((x) => (keyOf(x) === k ? { ...x, qty: Math.max(1, qty) } : x))
    );
  }

  function clear() {
    setItems([]);
  }

  const total = items.reduce((s, x) => s + x.price * x.qty, 0);
  const count = items.reduce((s, x) => s + x.qty, 0);

  return (
    <Ctx.Provider
      value={{ items, add, remove, setQty, clear, total, count, hydrated }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useCart() {
  const c = useContext(Ctx);
  if (!c) throw new Error("CartProvider manquant");
  return c;
}
