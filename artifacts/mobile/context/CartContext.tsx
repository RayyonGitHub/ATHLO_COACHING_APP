import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import type { CartItem, Product } from "@/lib/types";

interface CartContextValue {
  cart: CartItem[];
  addToCart: (product: Product, quantite?: number) => void;
  removeItemCompletely: (productId: number) => void;
  decrementQuantity: (productId: number) => void;
  clearCart: () => void;
  subTotal: number;
  shippingFee: number;
  cartTotal: number;
  cartCount: number;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);

  const addToCart = useCallback((product: Product, quantite = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? { ...i, quantite: Math.min(i.quantite + quantite, product.stock) }
            : i
        );
      }
      return [...prev, { product, quantite: Math.min(quantite, product.stock) }];
    });
  }, []);

  const removeItemCompletely = useCallback((productId: number) => {
    setCart((prev) => prev.filter((i) => i.product.id !== productId));
  }, []);

  const decrementQuantity = useCallback((productId: number) => {
    setCart((prev) => {
      const item = prev.find((i) => i.product.id === productId);
      if (!item) return prev;
      if (item.quantite <= 1) return prev.filter((i) => i.product.id !== productId);
      return prev.map((i) =>
        i.product.id === productId ? { ...i, quantite: i.quantite - 1 } : i
      );
    });
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const subTotal = useMemo(
    () => cart.reduce((sum, i) => sum + parseFloat(i.product.prix) * i.quantite, 0),
    [cart]
  );

  const shippingFee = cart.length > 0 ? 5 : 0;
  const cartTotal = subTotal + shippingFee;
  const cartCount = cart.reduce((sum, i) => sum + i.quantite, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeItemCompletely,
        decrementQuantity,
        clearCart,
        subTotal,
        shippingFee,
        cartTotal,
        cartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
