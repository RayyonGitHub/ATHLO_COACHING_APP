import api from "./api";
import type { CartItem, Category, Order, Product } from "./types";

export function fetchProducts(): Promise<Product[]> {
  return api.get<Product[]>("/api/shop/products/");
}

export function fetchCategories(): Promise<Category[]> {
  return api.get<Category[]>("/api/shop/categories/");
}

export function createCategory(data: {
  nom: string;
  slug: string;
}): Promise<Category> {
  return api.post<Category>("/api/shop/categories/", data);
}

export function createPaymentIntent(
  items: CartItem[],
  shippingFee: number = 0
): Promise<{ clientSecret: string }> {
  return api
    .post<{ client_secret: string }>("/api/shop/create-intent/", {
      items: items.map((i) => ({ id: i.product.id, quantite: i.quantite })),
      shipping_fee: shippingFee,
    })
    .then((r) => ({ clientSecret: r.client_secret }));
}

export function fetchOrderHistory(): Promise<Order[]> {
  return api.get<any[] | { results?: any[] }>("/api/athlete/commandes/").then((res) =>
    (Array.isArray(res) ? res : res.results ?? []).map((o) => ({
      ...o,
      statut: o.statut ?? o.status,
      montant_total: String(o.montant_total ?? o.montant_ttc ?? 0),
      shippingFee: Number(
        o.shippingFee ??
          o.shipping_fee ??
          o.frais_livraison ??
          o.frais_de_livraison ??
          o.montant_livraison ??
          0
      ),
      articles: Array.isArray(o.articles ?? o.lignes) ? (o.articles ?? o.lignes) : [],
    }))
  );
}

export function createProduct(data: FormData): Promise<Product> {
  return api.postForm<Product>("/api/shop/products/", data);
}

export function updateProduct(id: number, data: FormData): Promise<Product> {
  return api.patchForm<Product>(`/api/shop/products/${id}/`, data);
}

export function deleteProduct(id: number): Promise<void> {
  return api.delete<void>(`/api/shop/products/${id}/`);
}
