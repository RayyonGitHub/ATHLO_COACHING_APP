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
  hasPhysicalProduct: boolean;
}

const CartContext = createContext<CartContextValue | null>(null);
const SHIPPING_FEE = 4;
const isPhysicalProduct = (product: Product) => product.type_produit === "PHYSIQUE";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);

  const addToCart = useCallback((product: Product, quantite = 1) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      const isPhysical = isPhysicalProduct(product);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id
            ? {
                ...i,
                quantite: isPhysical
                  ? Math.min(i.quantite + quantite, product.stock)
                  : i.quantite + quantite,
              }
            : i
        );
      }
      return [
        ...prev,
        {
          product,
          quantite: isPhysical ? Math.min(quantite, product.stock) : quantite,
        },
      ];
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

  const hasPhysicalProduct = cart.some((item) => isPhysicalProduct(item.product));
  const shippingFee = hasPhysicalProduct ? SHIPPING_FEE : 0;
  const cartTotal = subTotal > 0 ? subTotal + shippingFee : 0;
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
        hasPhysicalProduct,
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
