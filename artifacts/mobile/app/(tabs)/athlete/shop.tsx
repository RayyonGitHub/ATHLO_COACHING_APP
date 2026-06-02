import { Ionicons } from "@expo/vector-icons";
import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { router, useFocusEffect } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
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
// Cart button with badge
// ---------------------------------------------------------------------------

function CartButton({ count }: { count: number }) {
  return (
    <Pressable
      onPress={() => router.push("/(tabs)/athlete/cart" as never)}
      hitSlop={12}
      style={{ position: "relative" }}
    >
      <Ionicons name="bag-outline" size={24} color="#fff" />
      {count > 0 && (
        <View
          style={{
            position: "absolute",
            top: -4,
            right: -6,
            backgroundColor: "#FF6B00",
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
// Skeleton loader
// ---------------------------------------------------------------------------

function SkeletonBox({ style }: { style?: object }) {
  return <View style={[{ backgroundColor: "#1A1A1A", borderRadius: 12 }, style]} />;
}

function ShopSkeleton() {
  return (
    <View style={{ paddingHorizontal: 18, paddingTop: 4 }}>
      <View style={{ flexDirection: "row", marginBottom: 16, paddingHorizontal: 6, gap: 8 }}>
        {[80, 90, 70].map((w, i) => (
          <SkeletonBox key={i} style={{ width: w, height: 32, borderRadius: 999 }} />
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={{ flex: 1, margin: 6, minWidth: "45%" }}>
            <SkeletonBox style={{ height: 120, marginBottom: 8, borderRadius: 16 }} />
            <SkeletonBox style={{ height: 13, width: "80%", marginBottom: 6 }} />
            <SkeletonBox style={{ height: 13, width: "40%" }} />
          </View>
        ))}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Product card (2 columns)
// ---------------------------------------------------------------------------

function ProductCard({
  product,
  onPress,
  onAdd,
}: {
  product: Product;
  onPress: () => void;
  onAdd: () => void;
}) {
  const prix = parseFloat(product.prix).toFixed(2);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;

  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        margin: 6,
        backgroundColor: "#111111",
        borderRadius: 20,
        overflow: "hidden",
        borderWidth: 1,
        borderColor: "#1E1E1E",
      }}
    >
      <View style={{ position: "relative" }}>
        {product.image ? (
          <Image
            source={{ uri: product.image }}
            style={{ width: "100%", height: 120 }}
            resizeMode="cover"
          />
        ) : (
          <View
            style={{
              width: "100%",
              height: 120,
              backgroundColor: "#1A1A1A",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Ionicons name="cube-outline" size={36} color="#2D2D2D" />
          </View>
        )}

        {/* Category badge */}
        {product.categorie_nom && (
          <View
            style={{
              position: "absolute",
              top: 8,
              left: 8,
              backgroundColor: "rgba(0,0,0,0.72)",
              borderRadius: 999,
              paddingHorizontal: 8,
              paddingVertical: 3,
            }}
          >
            <Text style={{ color: "#9CA3AF", fontSize: 9, fontWeight: "700", letterSpacing: 0.5 }}>
              {product.categorie_nom.toUpperCase()}
            </Text>
          </View>
        )}

        {/* Out of stock overlay */}
        {isOutOfStock && (
          <View
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,0.65)",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "#EF4444", fontWeight: "900", fontSize: 11, letterSpacing: 1 }}>
              ÉPUISÉ
            </Text>
          </View>
        )}

        {/* Quick add button */}
        {!isOutOfStock && (
          <Pressable
            onPress={onAdd}
            style={{
              position: "absolute",
              bottom: 8,
              right: 8,
              width: 28,
              height: 28,
              borderRadius: 9999,
              backgroundColor: "#FF6B00",
              alignItems: "center",
              justifyContent: "center",
            }}
            hitSlop={8}
          >
            <Ionicons name="add" size={18} color="#fff" />
          </Pressable>
        )}
      </View>

      <View style={{ padding: 12 }}>
        <Text
          style={{ color: "#fff", fontWeight: "600", fontSize: 13 }}
          numberOfLines={2}
        >
          {product.nom}
        </Text>
        <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 15, marginTop: 4 }}>
          {prix}€
        </Text>
        {isLowStock && (
          <View style={{ flexDirection: "row", alignItems: "center", marginTop: 3, gap: 3 }}>
            <Ionicons name="warning-outline" size={10} color="#F59E0B" />
            <Text style={{ color: "#F59E0B", fontSize: 10 }}>Plus que {product.stock}</Text>
          </View>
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
  products,
}: {
  categories: Category[];
  selected: number | null;
  onSelect: (id: number | null) => void;
  products: Product[];
}) {
  const countFor = (id: number | null) =>
    id === null
      ? products.length
      : products.filter((p) => p.categorie === id).length;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 16, gap: 8 }}
    >
      {[null, ...categories.map((c) => c.id)].map((id) => {
        const label =
          id === null ? "Tous" : (categories.find((c) => c.id === id)?.nom ?? "");
        const active = selected === id;
        const count = countFor(id);
        return (
          <Pressable
            key={id ?? "all"}
            onPress={() => onSelect(id)}
            style={{
              flexDirection: "row",
              alignItems: "center",
              borderRadius: 999,
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderWidth: 1,
              borderColor: active ? "#FF6B00" : "#1E1E1E",
              backgroundColor: active ? "rgba(255,107,0,0.1)" : "#111111",
              gap: 6,
            }}
          >
            <Text
              style={{
                color: active ? "#FF6B00" : "#6B7280",
                fontSize: 12,
                fontWeight: "700",
              }}
            >
              {label}
            </Text>
            <View
              style={{
                backgroundColor: active ? "rgba(255,107,0,0.2)" : "#1E1E1E",
                borderRadius: 999,
                paddingHorizontal: 5,
                paddingVertical: 1,
                minWidth: 18,
                alignItems: "center",
              }}
            >
              <Text
                style={{
                  color: active ? "#FF6B00" : "#4B5563",
                  fontSize: 9,
                  fontWeight: "900",
                }}
              >
                {count}
              </Text>
            </View>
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
      const [prods, cats] = await Promise.all([fetchProducts(), fetchCategories()]);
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

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const filtered = useMemo(() => {
    if (selectedCategory === null) return products;
    return products.filter((p) => p.categorie === selectedCategory);
  }, [products, selectedCategory]);

  const openDetail = useCallback((product: Product) => {
    setSelectedProduct(product);
    sheetRef.current?.expand();
  }, []);

  const handleQuickAdd = useCallback(
    (product: Product) => {
      addToCart(product);
      showToast(`${product.nom} ajouté !`);
    },
    [addToCart, showToast]
  );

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
    <SafeAreaView style={{ flex: 1, backgroundColor: "#090909" }}>
      {/* Header */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-start",
          justifyContent: "space-between",
          paddingHorizontal: 24,
          paddingTop: 24,
          paddingBottom: 16,
        }}
      >
        <View>
          <Text
            style={{
              color: "#fff",
              fontWeight: "900",
              fontStyle: "italic",
              textTransform: "uppercase",
              letterSpacing: -1,
              fontSize: 32,
              lineHeight: 34,
            }}
          >
            STORE
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 13, marginTop: 4 }}>
            Boutique coach
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16, paddingTop: 6 }}>
          <Pressable
            onPress={() => router.push("/(tabs)/athlete/invoices" as never)}
            hitSlop={12}
            style={{ flexDirection: "row", alignItems: "center", gap: 5 }}
          >
            <Ionicons name="receipt-outline" size={15} color="#6B7280" />
            <Text style={{ color: "#6B7280", fontSize: 11, fontWeight: "700", textTransform: "uppercase" }}>
              Commandes
            </Text>
          </Pressable>
          <CartButton count={cartCount} />
        </View>
      </View>

      {/* Category pills */}
      {!isLoading && !error && (
        <CategoryPills
          categories={categories}
          selected={selectedCategory}
          onSelect={setSelectedCategory}
          products={products}
        />
      )}

      {/* Content */}
      {isLoading ? (
        <ShopSkeleton />
      ) : error ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 24 }}>
          <Ionicons name="cloud-offline-outline" size={48} color="#2D2D2D" style={{ marginBottom: 16 }} />
          <Text style={{ color: "#fff", fontWeight: "600", marginBottom: 8 }}>
            Impossible de charger
          </Text>
          <Text style={{ color: "#6B7280", fontSize: 13, textAlign: "center", marginBottom: 20 }}>
            {error}
          </Text>
          <Pressable
            onPress={load}
            style={{
              backgroundColor: "#FF6B00",
              borderRadius: 12,
              paddingHorizontal: 24,
              paddingVertical: 10,
            }}
          >
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5 }}>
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
            <ProductCard
              product={item}
              onPress={() => openDetail(item)}
              onAdd={() => handleQuickAdd(item)}
            />
          )}
          contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 120 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingTop: 80 }}>
              <Ionicons name="bag-outline" size={52} color="#2D2D2D" style={{ marginBottom: 16 }} />
              <Text style={{ color: "#fff", fontWeight: "600", fontSize: 16, marginBottom: 6 }}>
                Aucun produit disponible
              </Text>
              <Text style={{ color: "#6B7280", fontSize: 13, textAlign: "center" }}>
                Votre coach n'a pas encore ajouté de produits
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
            backgroundColor: "#16A34A",
            borderRadius: 14,
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <Ionicons name="checkmark-circle" size={18} color="#fff" />
          <Text style={{ color: "#fff", fontWeight: "600", fontSize: 13 }}>{toastMsg}</Text>
        </Animated.View>
      ) : null}

      {/* Product detail BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#111111" }}
        handleIndicatorStyle={{ backgroundColor: "#2D2D2D" }}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}
        >
          {selectedProduct && (
            <>
              {selectedProduct.image ? (
                <Image
                  source={{ uri: selectedProduct.image }}
                  style={{ width: "100%", height: 200, borderRadius: 16, marginBottom: 16 }}
                  resizeMode="cover"
                />
              ) : (
                <View
                  style={{
                    width: "100%",
                    height: 180,
                    borderRadius: 16,
                    backgroundColor: "#1A1A1A",
                    alignItems: "center",
                    justifyContent: "center",
                    marginBottom: 16,
                  }}
                >
                  <Ionicons name="cube-outline" size={56} color="#2D2D2D" />
                </View>
              )}

              {/* Badges row */}
              <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 10, gap: 8 }}>
                {selectedProduct.categorie_nom && (
                  <View
                    style={{
                      backgroundColor: "#1E1E1E",
                      borderRadius: 999,
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                    }}
                  >
                    <Text style={{ color: "#6B7280", fontSize: 11, fontWeight: "700" }}>
                      {selectedProduct.categorie_nom}
                    </Text>
                  </View>
                )}
                <View
                  style={{
                    backgroundColor: selectedProduct.stock > 0
                      ? "rgba(34,197,94,0.1)"
                      : "rgba(239,68,68,0.1)",
                    borderRadius: 999,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Ionicons
                    name={selectedProduct.stock > 0 ? "checkmark-circle-outline" : "close-circle-outline"}
                    size={12}
                    color={selectedProduct.stock > 0 ? "#22C55E" : "#EF4444"}
                  />
                  <Text
                    style={{
                      color: selectedProduct.stock > 0 ? "#22C55E" : "#EF4444",
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    {selectedProduct.stock > 0 ? `${selectedProduct.stock} en stock` : "Épuisé"}
                  </Text>
                </View>
              </View>

              {/* Name */}
              <Text
                style={{
                  color: "#fff",
                  fontWeight: "900",
                  fontStyle: "italic",
                  textTransform: "uppercase",
                  letterSpacing: -0.5,
                  fontSize: 20,
                  marginBottom: 6,
                }}
              >
                {selectedProduct.nom}
              </Text>

              {/* Description */}
              {selectedProduct.description ? (
                <Text style={{ color: "#9CA3AF", fontSize: 13, lineHeight: 20, marginBottom: 16 }}>
                  {selectedProduct.description}
                </Text>
              ) : null}

              {/* Price card + CTA */}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  backgroundColor: "#1A1A1A",
                  borderRadius: 16,
                  padding: 16,
                  marginTop: 4,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#4B5563", fontSize: 11, marginBottom: 2 }}>Prix unitaire</Text>
                  <Text style={{ color: "#FF6B00", fontWeight: "900", fontSize: 28 }}>
                    {parseFloat(selectedProduct.prix).toFixed(2)}€
                  </Text>
                </View>
                <Pressable
                  onPress={handleAddToCart}
                  disabled={selectedProduct.stock <= 0}
                  style={{
                    backgroundColor: selectedProduct.stock > 0 ? "#FF6B00" : "#1E1E1E",
                    borderRadius: 12,
                    paddingHorizontal: 20,
                    paddingVertical: 14,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    opacity: selectedProduct.stock <= 0 ? 0.5 : 1,
                  }}
                >
                  <Ionicons
                    name={selectedProduct.stock > 0 ? "bag-add-outline" : "close-outline"}
                    size={16}
                    color="#fff"
                  />
                  <Text
                    style={{
                      color: "#fff",
                      fontWeight: "900",
                      fontSize: 12,
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                    }}
                  >
                    {selectedProduct.stock > 0 ? "Ajouter" : "Épuisé"}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}
