import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useCart } from "@/context/CartContext";
import { fetchCategories, fetchProducts } from "@/lib/shop-api";
import type { Category, Product } from "@/lib/types";

// ---------------------------------------------------------------------------
// Cart icon with badge
// ---------------------------------------------------------------------------

function CartButton({ count }: { count: number }) {
  return (
    <Pressable
      onPress={() => router.push("/(tabs)/athlete/cart" as never)}
      hitSlop={12}
      style={{ position: "relative" }}
    >
      <Text style={{ fontSize: 24 }}>🛒</Text>
      {count > 0 && (
        <View
          style={{
            position: "absolute",
            top: -4,
            right: -6,
            backgroundColor: "#EF4444",
            borderRadius: 9999,
            minWidth: 16,
            height: 16,
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 3,
          }}
        >
          <Text style={{ color: "#fff", fontSize: 9, fontWeight: "900" }}>
            {count > 99 ? "99+" : count}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Product card (2 columns)
// ---------------------------------------------------------------------------

function ProductCard({
  product,
  onPress,
}: {
  product: Product;
  onPress: () => void;
}) {
  const prix = parseFloat(product.prix).toFixed(2);
  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, margin: 6 }}
      className="bg-card border border-border rounded-2xl overflow-hidden"
    >
      {product.image ? (
        <Image
          source={{ uri: product.image }}
          style={{ width: "100%", height: 120 }}
          resizeMode="cover"
        />
      ) : (
        <View
          className="w-full bg-[#2D2D2D] items-center justify-center"
          style={{ height: 120 }}
        >
          <Text style={{ fontSize: 32 }}>📦</Text>
        </View>
      )}
      <View className="p-3">
        <Text
          className="text-white font-semibold text-sm"
          numberOfLines={2}
        >
          {product.nom}
        </Text>
        <Text className="text-primary font-black text-base mt-1">{prix}€</Text>
        {product.stock <= 0 && (
          <Text className="text-red-400 text-xs mt-0.5">Rupture de stock</Text>
        )}
        {product.stock > 0 && product.stock <= 5 && (
          <Text className="text-yellow-400 text-xs mt-0.5">
            Plus que {product.stock}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Category pills
// ---------------------------------------------------------------------------

function CategoryPills({
  categories,
  selected,
  onSelect,
}: {
  categories: Category[];
  selected: number | null;
  onSelect: (id: number | null) => void;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 12, gap: 8 }}
    >
      {[null, ...categories.map((c) => c.id)].map((id) => {
        const label =
          id === null ? "Tous" : (categories.find((c) => c.id === id)?.nom ?? "");
        const active = selected === id;
        return (
          <Pressable
            key={id ?? "all"}
            onPress={() => onSelect(id)}
            className="rounded-full px-4 py-1.5 border"
            style={{
              borderColor: active ? "#FF6B00" : "#3D3D3D",
              backgroundColor: active ? "#FF6B0020" : "#2D2D2D",
            }}
          >
            <Text
              className="text-xs font-bold"
              style={{ color: active ? "#FF6B00" : "#9CA3AF" }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

export default function AthleteShop() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const { addToCart, cartCount } = useCart();

  const toastOpacity = useRef(new Animated.Value(0)).current;
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["55%", "80%"], []);

  const showToast = useCallback(
    (msg: string) => {
      setToastMsg(msg);
      Animated.sequence([
        Animated.timing(toastOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
        Animated.delay(1500),
        Animated.timing(toastOpacity, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start(() => setToastMsg(null));
    },
    [toastOpacity]
  );

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [prods, cats] = await Promise.all([
        fetchProducts(),
        fetchCategories(),
      ]);
      setProducts(prods);
      setCategories(cats);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Erreur de chargement");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    if (selectedCategory === null) return products;
    return products.filter((p) => p.categorie === selectedCategory);
  }, [products, selectedCategory]);

  const openDetail = useCallback((product: Product) => {
    setSelectedProduct(product);
    sheetRef.current?.expand();
  }, []);

  const handleAddToCart = useCallback(() => {
    if (!selectedProduct) return;
    addToCart(selectedProduct);
    sheetRef.current?.close();
    showToast(`${selectedProduct.nom} ajouté au panier !`);
  }, [selectedProduct, addToCart, showToast]);

  const renderBackdrop = useCallback(
    (props: Parameters<typeof BottomSheetBackdrop>[0]) => (
      <BottomSheetBackdrop
        {...props}
        disappearsOnIndex={-1}
        appearsOnIndex={0}
        opacity={0.6}
      />
    ),
    []
  );

  return (
    <SafeAreaView className="flex-1 bg-background">
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          BOUTIQUE
        </Text>
        <View className="flex-row items-center gap-4">
          <Pressable
            onPress={() => router.push("/(tabs)/athlete/invoices" as never)}
            hitSlop={12}
          >
            <Text className="text-primary text-xs font-bold uppercase">
              Commandes →
            </Text>
          </Pressable>
          <CartButton count={cartCount} />
        </View>
      </View>

      {/* Category pills */}
      <CategoryPills
        categories={categories}
        selected={selectedCategory}
        onSelect={setSelectedCategory}
      />

      {/* Content */}
      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">
            Impossible de charger
          </Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable onPress={load} className="bg-primary rounded-xl px-6 py-2">
            <Text className="text-white font-black text-xs uppercase">
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={load}
              tintColor="#FF6B00"
              colors={["#FF6B00"]}
            />
          }
          renderItem={({ item }) => (
            <ProductCard product={item} onPress={() => openDetail(item)} />
          )}
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingBottom: 100,
          }}
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">🛍️</Text>
              <Text className="text-white font-semibold">
                Aucun produit disponible
              </Text>
            </View>
          }
        />
      )}

      {/* Toast */}
      {toastMsg ? (
        <Animated.View
          style={{
            position: "absolute",
            bottom: 100,
            left: 24,
            right: 24,
            opacity: toastOpacity,
          }}
          className="bg-[#22C55E] rounded-xl px-4 py-3 items-center"
        >
          <Text className="text-white font-semibold text-sm">{toastMsg}</Text>
        </Animated.View>
      ) : null}

      {/* Product detail BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          {selectedProduct && (
            <>
              {selectedProduct.image ? (
                <Image
                  source={{ uri: selectedProduct.image }}
                  style={{
                    width: "100%",
                    height: 200,
                    borderRadius: 16,
                    marginBottom: 16,
                  }}
                  resizeMode="cover"
                />
              ) : (
                <View
                  className="w-full bg-[#2D2D2D] rounded-2xl items-center justify-center mb-4"
                  style={{ height: 200 }}
                >
                  <Text style={{ fontSize: 48 }}>📦</Text>
                </View>
              )}

              <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-1">
                {selectedProduct.nom}
              </Text>
              <Text className="text-primary font-black text-2xl mb-3">
                {parseFloat(selectedProduct.prix).toFixed(2)}€
              </Text>

              {selectedProduct.categorie_nom && (
                <View className="bg-[#2D2D2D] self-start rounded-full px-3 py-1 mb-3">
                  <Text className="text-gray-400 text-xs">
                    {selectedProduct.categorie_nom}
                  </Text>
                </View>
              )}

              {selectedProduct.description ? (
                <Text className="text-gray-400 text-sm leading-5 mb-4">
                  {selectedProduct.description}
                </Text>
              ) : null}

              <Text className="text-gray-500 text-xs mb-6">
                Stock :{" "}
                {selectedProduct.stock > 0
                  ? selectedProduct.stock
                  : "Épuisé"}
              </Text>

              <Pressable
                onPress={handleAddToCart}
                disabled={selectedProduct.stock <= 0}
                className={`bg-primary rounded-xl py-4 items-center ${
                  selectedProduct.stock <= 0 ? "opacity-40" : ""
                }`}
              >
                <Text className="text-white font-black italic uppercase tracking-tighter text-sm">
                  {selectedProduct.stock > 0
                    ? "AJOUTER AU PANIER"
                    : "RUPTURE DE STOCK"}
                </Text>
              </Pressable>
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
