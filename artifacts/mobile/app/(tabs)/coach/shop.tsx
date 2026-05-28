import BottomSheet, {
  BottomSheetBackdrop,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import * as ImagePicker from "expo-image-picker";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  createCategory,
  createProduct,
  deleteProduct,
  fetchCategories,
  fetchProducts,
  updateProduct,
} from "@/lib/shop-api";
import type { Category, Product } from "@/lib/types";

// ---------------------------------------------------------------------------
// Product row
// ---------------------------------------------------------------------------

function ProductRow({
  product,
  categories,
  onEdit,
  onDelete,
}: {
  product: Product;
  categories: Category[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const catName =
    categories.find((c) => c.id === product.categorie)?.nom ??
    product.categorie_nom ??
    "—";

  return (
    <View className="flex-row items-center bg-card border border-border rounded-2xl px-4 py-3 mb-2">
      {product.image ? (
        <Image
          source={{ uri: product.image }}
          style={{ width: 56, height: 56, borderRadius: 10, marginRight: 12 }}
          resizeMode="cover"
        />
      ) : (
        <View
          className="bg-[#2D2D2D] rounded-xl items-center justify-center mr-3"
          style={{ width: 56, height: 56 }}
        >
          <Text style={{ fontSize: 20 }}>📦</Text>
        </View>
      )}

      <View className="flex-1">
        <Text className="text-white font-semibold text-sm" numberOfLines={1}>
          {product.nom}
        </Text>
        <Text className="text-primary font-black text-sm mt-0.5">
          {parseFloat(product.prix).toFixed(2)}€
        </Text>
        <View className="flex-row items-center gap-2 mt-0.5">
          <Text className="text-gray-500 text-xs">Stock : {product.stock}</Text>
          {catName !== "—" && (
            <Text className="text-gray-600 text-xs">· {catName}</Text>
          )}
          {!product.est_actif && (
            <Text className="text-yellow-500 text-xs">· Inactif</Text>
          )}
        </View>
      </View>

      <View className="flex-row gap-2 ml-2">
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          className="bg-[#2D2D2D] rounded-xl px-3 py-1.5"
        >
          <Text className="text-white text-xs font-semibold">✏️</Text>
        </Pressable>
        <Pressable
          onPress={onDelete}
          hitSlop={8}
          className="bg-red-900/30 border border-red-800/50 rounded-xl px-3 py-1.5"
        >
          <Text className="text-red-400 text-xs font-semibold">🗑️</Text>
        </Pressable>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Main screen
// ---------------------------------------------------------------------------

type FormMode = "create" | "edit";

export default function CoachShop() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Product form
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [nom, setNom] = useState("");
  const [prix, setPrix] = useState("");
  const [stock, setStock] = useState("");
  const [description, setDescription] = useState("");
  const [selectedCat, setSelectedCat] = useState<number | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // New category inline form
  const [newCatNom, setNewCatNom] = useState("");
  const [showCatForm, setShowCatForm] = useState(false);
  const [isSavingCat, setIsSavingCat] = useState(false);

  const sheetRef = useRef<BottomSheet>(null);
  const snapPoints = useMemo(() => ["70%", "95%"], []);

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
      setError(
        (err as { message?: string })?.message ?? "Erreur de chargement"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = useCallback(() => {
    setNom("");
    setPrix("");
    setStock("");
    setDescription("");
    setSelectedCat(null);
    setImageUri(null);
    setFormError(null);
    setShowCatForm(false);
    setNewCatNom("");
  }, []);

  const openCreate = useCallback(() => {
    setFormMode("create");
    setEditingProduct(null);
    resetForm();
    sheetRef.current?.expand();
  }, [resetForm]);

  const openEdit = useCallback(
    (product: Product) => {
      setFormMode("edit");
      setEditingProduct(product);
      setNom(product.nom);
      setPrix(product.prix);
      setStock(String(product.stock));
      setDescription(product.description ?? "");
      setSelectedCat(product.categorie);
      setImageUri(null);
      setFormError(null);
      setShowCatForm(false);
      setNewCatNom("");
      sheetRef.current?.expand();
    },
    []
  );

  const pickImage = useCallback(async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  }, []);

  const handleCreateCategory = useCallback(async () => {
    if (!newCatNom.trim()) return;
    const slug = newCatNom
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
    setIsSavingCat(true);
    try {
      const cat = await createCategory({ nom: newCatNom.trim(), slug });
      setCategories((prev) => [...prev, cat]);
      setSelectedCat(cat.id);
      setNewCatNom("");
      setShowCatForm(false);
    } catch (err) {
      setFormError((err as { message?: string })?.message ?? "Erreur catégorie");
    } finally {
      setIsSavingCat(false);
    }
  }, [newCatNom]);

  const handleSave = useCallback(async () => {
    if (!nom.trim() || !description.trim() || !prix.trim() || !stock.trim()) {
      setFormError("Nom, description, prix et stock sont requis.");
      return;
    }
    const prixNum = parseFloat(prix);
    const stockNum = parseInt(stock, 10);
    if (isNaN(prixNum) || prixNum < 0) {
      setFormError("Prix invalide.");
      return;
    }
    if (isNaN(stockNum) || stockNum < 0) {
      setFormError("Stock invalide.");
      return;
    }

    setIsSaving(true);
    setFormError(null);

    try {
      const fd = new FormData();
      fd.append("nom", nom.trim());
      fd.append("prix", String(prixNum));
      fd.append("stock", String(stockNum));
      fd.append("description", description.trim());
      if (selectedCat !== null) {
        fd.append("categorie", String(selectedCat));
      }
      if (imageUri) {
        const filename = imageUri.split("/").pop() ?? "product.jpg";
        fd.append("image", {
          uri: imageUri,
          type: "image/jpeg",
          name: filename,
        } as unknown as Blob);
      }

      if (formMode === "edit" && editingProduct) {
        await updateProduct(editingProduct.id, fd);
      } else {
        await createProduct(fd);
      }

      sheetRef.current?.close();
      await load();
    } catch (err) {
      setFormError(
        (err as { message?: string })?.message ?? "Impossible de sauvegarder."
      );
    } finally {
      setIsSaving(false);
    }
  }, [
    nom,
    prix,
    stock,
    description,
    selectedCat,
    imageUri,
    formMode,
    editingProduct,
    load,
  ]);

  const handleDelete = useCallback(
    (product: Product) => {
      Alert.alert(
        "Supprimer ce produit",
        `Voulez-vous vraiment supprimer "${product.nom}" ?`,
        [
          { text: "Annuler", style: "cancel" },
          {
            text: "Supprimer",
            style: "destructive",
            onPress: () => {
              void (async () => {
                try {
                  await deleteProduct(product.id);
                  await load();
                } catch (err) {
                  Alert.alert(
                    "Erreur",
                    (err as { message?: string })?.message ??
                      "Impossible de supprimer."
                  );
                }
              })();
            },
          },
        ]
      );
    },
    [load]
  );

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
      <View className="px-6 pt-6 pb-3">
        <Text className="text-white font-black italic uppercase tracking-tighter text-3xl">
          MA BOUTIQUE
        </Text>
        <Text className="text-gray-500 text-sm mt-1">
          {products.length} produit{products.length > 1 ? "s" : ""}
        </Text>
      </View>

      {/* Content */}
      {isLoading && products.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FF6B00" size="large" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-white font-semibold mb-2">
            Impossible de charger
          </Text>
          <Text className="text-gray-500 text-sm text-center mb-4">{error}</Text>
          <Pressable
            onPress={() => void load()}
            className="bg-primary rounded-xl px-6 py-2"
          >
            <Text className="text-white font-black text-xs uppercase">
              Réessayer
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <ProductRow
              product={item}
              categories={categories}
              onEdit={() => openEdit(item)}
              onDelete={() => handleDelete(item)}
            />
          )}
          contentContainerStyle={{
            paddingHorizontal: 24,
            paddingTop: 4,
            paddingBottom: 120,
          }}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={() => void load()}
              tintColor="#FF6B00"
              colors={["#FF6B00"]}
            />
          }
          ListEmptyComponent={
            <View className="items-center py-16">
              <Text className="text-5xl mb-4">🏪</Text>
              <Text className="text-white font-semibold mb-1">
                Aucun produit
              </Text>
              <Text className="text-gray-500 text-sm text-center">
                Ajoutez votre premier produit avec le bouton +
              </Text>
            </View>
          }
        />
      )}

      {/* FAB */}
      <Pressable
        onPress={openCreate}
        style={{ position: "absolute", bottom: 24, right: 24 }}
        className="w-14 h-14 rounded-full bg-primary items-center justify-center"
        hitSlop={8}
      >
        <Text
          className="text-white text-3xl font-light"
          style={{ lineHeight: 36 }}
        >
          +
        </Text>
      </Pressable>

      {/* Product form BottomSheet */}
      <BottomSheet
        ref={sheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor: "#1E1E1E" }}
        handleIndicatorStyle={{ backgroundColor: "#6B7280" }}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48 }}
        >
          <Text className="text-white font-black italic uppercase tracking-tighter text-xl mb-4">
            {formMode === "create" ? "NOUVEAU PRODUIT" : "MODIFIER LE PRODUIT"}
          </Text>

          {formError && (
            <View className="bg-red-900/40 border border-red-700 rounded-xl px-4 py-3 mb-4">
              <Text className="text-red-400 text-sm">{formError}</Text>
            </View>
          )}

          {/* Nom */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Nom *</Text>
            <TextInput
              value={nom}
              onChangeText={setNom}
              placeholder="ex: Protéines whey"
              placeholderTextColor="#6B7280"
              style={inputStyle}
            />
          </View>

          {/* Prix + Stock */}
          <View className="flex-row gap-3 mb-4">
            <View className="flex-1">
              <Text className="text-gray-400 text-xs mb-1.5">Prix (€) *</Text>
              <TextInput
                value={prix}
                onChangeText={setPrix}
                placeholder="29.99"
                placeholderTextColor="#6B7280"
                keyboardType="decimal-pad"
                style={inputStyle}
              />
            </View>
            <View className="flex-1">
              <Text className="text-gray-400 text-xs mb-1.5">Stock *</Text>
              <TextInput
                value={stock}
                onChangeText={setStock}
                placeholder="50"
                placeholderTextColor="#6B7280"
                keyboardType="number-pad"
                style={inputStyle}
              />
            </View>
          </View>

          {/* Description */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-1.5">Description *</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Décrivez votre produit…"
              placeholderTextColor="#6B7280"
              multiline
              numberOfLines={3}
              style={[inputStyle, { minHeight: 72, textAlignVertical: "top" }]}
            />
          </View>

          {/* Catégorie */}
          <View className="mb-4">
            <Text className="text-gray-400 text-xs mb-2">Catégorie</Text>
            <View className="flex-row flex-wrap gap-2 mb-2">
              {categories.map((cat) => {
                const active = selectedCat === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() =>
                      setSelectedCat(active ? null : cat.id)
                    }
                    className="rounded-full px-3 py-1.5 border"
                    style={{
                      borderColor: active ? "#FF6B00" : "#3D3D3D",
                      backgroundColor: active ? "#FF6B0020" : "#2D2D2D",
                    }}
                  >
                    <Text
                      className="text-xs font-bold"
                      style={{ color: active ? "#FF6B00" : "#9CA3AF" }}
                    >
                      {cat.nom}
                    </Text>
                  </Pressable>
                );
              })}
              <Pressable
                onPress={() => setShowCatForm((s) => !s)}
                className="rounded-full px-3 py-1.5 border border-dashed border-gray-600"
                style={{ backgroundColor: "#2D2D2D" }}
              >
                <Text className="text-xs font-bold text-gray-500">
                  + Nouvelle
                </Text>
              </Pressable>
            </View>

            {showCatForm && (
              <View className="flex-row gap-2 mt-1">
                <TextInput
                  value={newCatNom}
                  onChangeText={setNewCatNom}
                  placeholder="Nom de la catégorie"
                  placeholderTextColor="#6B7280"
                  style={[inputStyle, { flex: 1 }]}
                />
                <Pressable
                  onPress={() => void handleCreateCategory()}
                  disabled={isSavingCat || !newCatNom.trim()}
                  className="bg-primary rounded-xl px-4 items-center justify-center"
                  style={{ opacity: !newCatNom.trim() ? 0.5 : 1 }}
                >
                  {isSavingCat ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text className="text-white font-bold text-xs">OK</Text>
                  )}
                </Pressable>
              </View>
            )}
          </View>

          {/* Image */}
          <View className="mb-6">
            <Text className="text-gray-400 text-xs mb-2">Image</Text>
            {imageUri ? (
              <View>
                <Image
                  source={{ uri: imageUri }}
                  style={{ width: "100%", height: 140, borderRadius: 12 }}
                  resizeMode="cover"
                />
                <Pressable
                  onPress={() => setImageUri(null)}
                  className="mt-2 items-center"
                >
                  <Text className="text-gray-500 text-xs">
                    Supprimer l'image
                  </Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                onPress={() => void pickImage()}
                className="bg-[#2D2D2D] border border-dashed border-gray-600 rounded-xl py-6 items-center"
              >
                <Text className="text-3xl mb-2">📷</Text>
                <Text className="text-gray-400 text-sm font-semibold">
                  Choisir une image
                </Text>
                {formMode === "edit" && editingProduct?.image && (
                  <Text className="text-gray-600 text-xs mt-1">
                    Image actuelle conservée si vide
                  </Text>
                )}
              </Pressable>
            )}
          </View>

          <Pressable
            onPress={() => void handleSave()}
            disabled={isSaving}
            className={`bg-primary rounded-xl py-4 items-center ${
              isSaving ? "opacity-60" : ""
            }`}
            style={{ minHeight: 52, justifyContent: "center" }}
          >
            {isSaving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text
                className="text-white font-black uppercase text-sm text-center px-2"
                style={{ width: "100%", flexShrink: 1, lineHeight: 18 }}
              >
                {formMode === "create" ? "Ajouter le produit" : "Enregistrer"}
              </Text>
            )}
          </Pressable>
        </BottomSheetScrollView>
      </BottomSheet>
    </SafeAreaView>
  );
}

const inputStyle = {
  backgroundColor: "#2D2D2D",
  borderRadius: 12,
  paddingHorizontal: 12,
  paddingVertical: 12,
  color: "#fff",
  fontSize: 14,
  borderWidth: 1,
  borderColor: "#3D3D3D",
} as const;
