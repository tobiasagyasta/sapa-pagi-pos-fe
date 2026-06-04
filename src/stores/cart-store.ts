import { create } from "zustand";

import type { Menu } from "@/lib/types";

export type CartItem = {
  menu: Menu;
  quantity: number;
  notes: string;
};

type CartState = {
  items: CartItem[];
  addMenu: (menu: Menu) => void;
  updateQuantity: (menuId: string, quantity: number) => void;
  updateNotes: (menuId: string, notes: string) => void;
  clearCart: () => void;
};

export const useCartStore = create<CartState>((set) => ({
  items: [],
  addMenu: (menu) =>
    set((state) => {
      const existing = state.items.find((item) => item.menu.id === menu.id);

      if (existing) {
        return {
          items: state.items.map((item) =>
            item.menu.id === menu.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          ),
        };
      }

      return { items: [...state.items, { menu, quantity: 1, notes: "" }] };
    }),
  updateQuantity: (menuId, quantity) =>
    set((state) => ({
      items:
        quantity < 1
          ? state.items.filter((item) => item.menu.id !== menuId)
          : state.items.map((item) =>
              item.menu.id === menuId ? { ...item, quantity } : item,
            ),
    })),
  updateNotes: (menuId, notes) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.menu.id === menuId ? { ...item, notes } : item,
      ),
    })),
  clearCart: () => set({ items: [] }),
}));
