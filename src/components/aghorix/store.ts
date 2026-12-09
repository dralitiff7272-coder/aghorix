import { useSyncExternalStore } from "react";

import type { CollectionFilter } from "./watches";

/*
 * Shop state in the browser: cart, wishlist and recently viewed watches live in the
 * visitor's localStorage. At checkout the order is saved to the store database (see
 * src/server/store.server.ts) and then sent to WhatsApp.
 * Also holds which panel or dialog is open, so any component can open the cart,
 * a watch, the size guide or a policy without passing callbacks around.
 */

export type CartLine = { id: string; qty: number };
export type Panel = "cart" | "wishlist" | "search" | "sizeGuide" | null;
export type PolicyKey = "shipping" | "exchange" | "warranty" | "privacy" | "terms";

type State = {
  cart: CartLine[];
  wishlist: string[];
  recent: string[];
  panel: Panel;
  viewing: string | null;
  policy: PolicyKey | null;
  filter: CollectionFilter;
};

const KEY = "agx-shop";
const EMPTY: State = {
  cart: [],
  wishlist: [],
  recent: [],
  panel: null,
  viewing: null,
  policy: null,
  filter: null,
};

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<State>;
    state = {
      ...state,
      cart: Array.isArray(saved.cart) ? saved.cart : [],
      wishlist: Array.isArray(saved.wishlist) ? saved.wishlist : [],
      recent: Array.isArray(saved.recent) ? saved.recent : [],
    };
  } catch {
    // Corrupt or blocked storage: start empty.
  }
}

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  try {
    const { cart, wishlist, recent } = state;
    localStorage.setItem(KEY, JSON.stringify({ cart, wishlist, recent }));
  } catch {
    // Private mode: state still works for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  // Saved state is read after the first render, so let subscribers re-read it.
  queueMicrotask(l);
  return () => listeners.delete(l);
}

export function useShop<T>(select: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(state),
    () => select(EMPTY),
  );
}

export const shop = {
  addToCart(id: string, qty = 1) {
    const line = state.cart.find((l) => l.id === id);
    set({
      cart: line
        ? state.cart.map((l) => (l.id === id ? { ...l, qty: Math.min(9, l.qty + qty) } : l))
        : [...state.cart, { id, qty }],
    });
  },
  setQty(id: string, qty: number) {
    set({
      cart:
        qty <= 0
          ? state.cart.filter((l) => l.id !== id)
          : state.cart.map((l) => (l.id === id ? { ...l, qty: Math.min(9, qty) } : l)),
    });
  },
  clearCart() {
    set({ cart: [] });
  },
  toggleWish(id: string) {
    set({
      wishlist: state.wishlist.includes(id)
        ? state.wishlist.filter((w) => w !== id)
        : [id, ...state.wishlist],
    });
  },
  view(id: string | null) {
    set(
      id
        ? { viewing: id, recent: [id, ...state.recent.filter((r) => r !== id)].slice(0, 8) }
        : { viewing: null },
    );
  },
  /** Records a watch as recently viewed without opening the pop-up (used by product pages). */
  remember(id: string) {
    set({ recent: [id, ...state.recent.filter((r) => r !== id)].slice(0, 8) });
  },
  open(panel: Panel) {
    set({ panel });
  },
  openPolicy(policy: PolicyKey | null) {
    set({ policy });
  },
  setFilter(filter: CollectionFilter) {
    set({ filter });
  },
};
