import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  PackagePlus,
  Pencil,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { uploadToCloudinary } from "@/lib/cloudinary";
import {
  ALGERIA_WILAYAS,
  DEFAULT_DELIVERY_SETTINGS,
  buildDefaultWilayaRates,
  formatDzd,
  loadDeliverySettings,
  loadProducts,
  saveDeliverySettings,
  saveProducts,
  type DeliverySettings,
  type Product,
} from "@/lib/store";

const ADMIN_ACCESS_CODE = "0549";
const ADMIN_SESSION_KEY = "velora_admin_unlocked";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "VELORA — Espace Admin" },
      {
        name: "description",
        content: "Gestion des produits et des tarifs de livraison Velora.",
      },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const [unlocked, setUnlocked] = useState(false);
  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);

  // Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageDragging, setImageDragging] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [productNotice, setProductNotice] = useState<string | null>(null);

  // Delivery state
  const [delivery, setDelivery] = useState<DeliverySettings>(
    DEFAULT_DELIVERY_SETTINGS,
  );
  const [wilayaSearch, setWilayaSearch] = useState("");
  const [deliverySaved, setDeliverySaved] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(ADMIN_SESSION_KEY) === "1") {
        setUnlocked(true);
      }
    } catch {
      // Ignore storage errors
    }
    setProducts(loadProducts());
    setDelivery(loadDeliverySettings());
  }, []);

  const filteredWilayas = useMemo(() => {
    const q = wilayaSearch.trim().toLowerCase();
    if (!q) return ALGERIA_WILAYAS;
    return ALGERIA_WILAYAS.filter(
      (w) => w.code.includes(q) || w.name.toLowerCase().includes(q),
    );
  }, [wilayaSearch]);

  function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (codeInput.trim() === ADMIN_ACCESS_CODE) {
      setUnlocked(true);
      setCodeError(null);
      setCodeInput("");
      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
      } catch {
        // Ignore storage errors
      }
    } else {
      setCodeError("Code d’accès incorrect.");
    }
  }

  function handleLock() {
    setUnlocked(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function resetProductForm() {
    setEditingId(null);
    setName("");
    setPrice("");
    setDescription("");
    setImageUrl("");
    setImageError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleProductImageFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const file = Array.from(fileList).find((f) => f.type.startsWith("image/"));
    if (!file) {
      setImageError("Veuillez sélectionner un fichier image.");
      return;
    }

    setImageError(null);
    setImageUploading(true);
    try {
      const uploaded = await uploadToCloudinary(file);
      setImageUrl(uploaded.secureUrl);
    } catch (err) {
      setImageError(
        err instanceof Error
          ? err.message
          : "Échec de l’envoi de l’image vers Cloudinary.",
      );
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericPrice = Number(price);
    const trimmedDescription = description.trim();
    const trimmedImage = imageUrl.trim();

    if (!trimmedName || !Number.isFinite(numericPrice) || numericPrice < 0 || !trimmedDescription) {
      return;
    }

    if (editingId) {
      const next = products.map((p) =>
        p.id === editingId
          ? {
              ...p,
              name: trimmedName,
              price: numericPrice,
              description: trimmedDescription,
              imageUrl: trimmedImage || undefined,
            }
          : p,
      );
      setProducts(next);
      saveProducts(next);
      setProductNotice("Produit mis à jour.");
    } else {
      const newProduct: Product = {
        id:
          typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: trimmedName,
        price: numericPrice,
        description: trimmedDescription,
        imageUrl: trimmedImage || undefined,
        createdAt: new Date().toISOString(),
      };
      const next = [newProduct, ...products];
      setProducts(next);
      saveProducts(next);
      setProductNotice("Produit ajouté à la boutique.");
    }

    resetProductForm();
    setTimeout(() => setProductNotice(null), 2500);
  }

  function startEditProduct(product: Product) {
    setEditingId(product.id);
    setName(product.name);
    setPrice(String(product.price));
    setDescription(product.description);
    setImageUrl(product.imageUrl ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function deleteProduct(id: string) {
    const next = products.filter((p) => p.id !== id);
    setProducts(next);
    saveProducts(next);
    if (editingId === id) {
      resetProductForm();
    }
  }

  const freeWilayaCount = useMemo(
    () =>
      Object.values(delivery.wilayaRates).filter((rate) => rate.free).length,
    [delivery.wilayaRates],
  );

  function updateWilayaRate(
    code: string,
    patch: Partial<{ homePrice: number; officePrice: number; free: boolean }>,
  ) {
    setDelivery((prev) => {
      const current = prev.wilayaRates[code] ?? {
        homePrice: prev.defaultHomePrice,
        officePrice: prev.defaultOfficePrice,
        free: false,
      };
      return {
        ...prev,
        wilayaRates: {
          ...prev.wilayaRates,
          [code]: { ...current, ...patch },
        },
      };
    });
    setDeliverySaved(false);
  }

  function applyDefaultsToAllWilayas() {
    const home = Math.max(0, Number(delivery.defaultHomePrice) || 0);
    const office = Math.max(0, Number(delivery.defaultOfficePrice) || 0);
    setDelivery((prev) => {
      const nextRates: DeliverySettings["wilayaRates"] = {};
      for (const w of ALGERIA_WILAYAS) {
        const existing = prev.wilayaRates[w.code];
        nextRates[w.code] = {
          homePrice: home,
          officePrice: office,
          free: existing?.free ?? false,
        };
      }
      return {
        defaultHomePrice: home,
        defaultOfficePrice: office,
        wilayaRates: nextRates,
      };
    });
    setDeliverySaved(false);
  }

  function setAllWilayasFree(free: boolean) {
    setDelivery((prev) => {
      const nextRates: DeliverySettings["wilayaRates"] = {};
      for (const w of ALGERIA_WILAYAS) {
        const existing = prev.wilayaRates[w.code] ?? {
          homePrice: prev.defaultHomePrice,
          officePrice: prev.defaultOfficePrice,
          free: false,
        };
        nextRates[w.code] = { ...existing, free };
      }
      return { ...prev, wilayaRates: nextRates };
    });
    setDeliverySaved(false);
  }

  function handleSaveDelivery(e: React.FormEvent) {
    e.preventDefault();
    const sanitizedRates = buildDefaultWilayaRates(
      Math.max(0, Number(delivery.defaultHomePrice) || 0),
      Math.max(0, Number(delivery.defaultOfficePrice) || 0),
    );
    for (const w of ALGERIA_WILAYAS) {
      const r = delivery.wilayaRates[w.code];
      if (r) {
        sanitizedRates[w.code] = {
          homePrice: Math.max(0, Number(r.homePrice) || 0),
          officePrice: Math.max(0, Number(r.officePrice) || 0),
          free: Boolean(r.free),
        };
      }
    }
    const sanitized: DeliverySettings = {
      defaultHomePrice: Math.max(0, Number(delivery.defaultHomePrice) || 0),
      defaultOfficePrice: Math.max(0, Number(delivery.defaultOfficePrice) || 0),
      wilayaRates: sanitizedRates,
    };
    setDelivery(sanitized);
    saveDeliverySettings(sanitized);
    setDeliverySaved(true);
    setTimeout(() => setDeliverySaved(false), 2500);
  }

  return (
    <main className="min-h-screen flex flex-col">
      <div className="announcement">ESPACE ADMINISTRATION VELORA</div>

      <header className="header">
        <Link to="/" className="brand" aria-label="Velora, accueil">
          <img src="/VELORA.png" width="90" height="90" alt="Velora" />
          <span>
            VELORA<small>ADMINISTRATION</small>
          </span>
        </Link>
        <div className="flex items-center gap-6">
          <Link to="/" className="header-order">
            <ArrowLeft size={16} /> Retour à la vitrine
          </Link>
          {unlocked && (
            <button
              type="button"
              onClick={handleLock}
              className="flex items-center gap-2 text-[10px] tracking-[1.5px] text-muted-foreground hover:text-primary"
            >
              <LogOut size={14} /> VERROUILLER
            </button>
          )}
        </div>
      </header>

      {!unlocked ? (
        <section className="flex-1 flex items-center justify-center px-6 py-20">
          <form
            onSubmit={handleUnlock}
            className="w-full max-w-md border border-border bg-card p-10"
          >
            <div className="eyebrow">
              <span /> ACCÈS PROTÉGÉ
            </div>
            <h1 className="mt-4 font-serif text-4xl tracking-normal text-foreground">
              Connexion <em>Admin</em>
            </h1>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Entrez le code d’accès pour gérer les produits et les tarifs de
              livraison.
            </p>

            <div className="mt-6">
              <label
                htmlFor="admin-code"
                className="block text-[10px] tracking-[2px] text-primary mb-2"
              >
                CODE D’ACCÈS
              </label>
              <div className="relative">
                <Lock
                  size={15}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  id="admin-code"
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    if (codeError) setCodeError(null);
                  }}
                  placeholder="••••"
                  className="w-full border border-border bg-background pl-10 pr-4 py-3 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>
            </div>

            {codeError && (
              <p role="alert" className="mt-3 text-xs text-red-400">
                {codeError}
              </p>
            )}

            <button type="submit" className="gold-button w-full mt-6">
              Accéder à l’espace admin <Lock size={15} />
            </button>
          </form>
        </section>
      ) : (
        <section className="section-wrap flex-1 w-full space-y-16">
          {/* Section Produits */}
          <div>
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span /> CATALOGUE
                </div>
                <h2>
                  Gérer les
                  <br />
                  <em>produits.</em>
                </h2>
              </div>
              <p>
                Ajoutez, modifiez ou supprimez des montres et pièces Velora.{" "}
                <Link to="/upload" className="text-primary underline">
                  Importer une image sur Cloudinary
                </Link>
              </p>
            </div>

            <div className="grid gap-10 lg:grid-cols-5">
              <form
                onSubmit={handleSaveProduct}
                className="lg:col-span-2 border border-border bg-card p-8 space-y-5 h-fit"
              >
                <div className="flex items-center justify-between">
                  <span className="eyebrow">
                    <span />
                    {editingId ? "MODIFIER LE PRODUIT" : "NOUVEAU PRODUIT"}
                  </span>
                  {editingId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1"
                    >
                      <X size={13} /> Annuler
                    </button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="product-name"
                    className="block text-[10px] tracking-[2px] text-primary mb-2"
                  >
                    NOM DU PRODUIT
                  </label>
                  <input
                    id="product-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Velora Chronographe Or"
                    className="w-full border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="product-price"
                    className="block text-[10px] tracking-[2px] text-primary mb-2"
                  >
                    PRIX (DA)
                  </label>
                  <input
                    id="product-price"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="Ex: 14500"
                    className="w-full border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="product-description"
                    className="block text-[10px] tracking-[2px] text-primary mb-2"
                  >
                    DESCRIPTION
                  </label>
                  <textarea
                    id="product-description"
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Cadran noir soleillé, bracelet acier..."
                    className="w-full border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="product-image"
                    className="block text-[10px] tracking-[2px] text-primary mb-2"
                  >
                    IMAGE DU PRODUIT (GLISSER-DÉPOSER OU URL)
                  </label>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      !imageUploading && fileInputRef.current?.click()
                    }
                    onKeyDown={(e) => {
                      if (
                        (e.key === "Enter" || e.key === " ") &&
                        !imageUploading
                      ) {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setImageDragging(true);
                    }}
                    onDragLeave={() => setImageDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setImageDragging(false);
                      void handleProductImageFiles(e.dataTransfer.files);
                    }}
                    className={`border p-5 text-center transition-colors cursor-pointer mb-3 ${
                      imageDragging
                        ? "border-primary bg-secondary"
                        : "border-border bg-background hover:border-primary/60"
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleProductImageFiles(e.target.files)
                      }
                    />
                    {imageUrl ? (
                      <div className="space-y-2">
                        <img
                          src={imageUrl}
                          alt="Aperçu du produit"
                          className="mx-auto max-h-40 w-full object-cover"
                        />
                        <div className="flex items-center justify-center gap-4 text-[11px]">
                          <span className="text-primary">
                            Glissez ou cliquez pour remplacer
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setImageUrl("");
                              if (fileInputRef.current)
                                fileInputRef.current.value = "";
                            }}
                            className="text-muted-foreground hover:text-red-400"
                          >
                            Retirer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 py-2">
                        {imageUploading ? (
                          <Loader2
                            size={20}
                            className="animate-spin text-primary"
                          />
                        ) : (
                          <ImagePlus size={20} className="text-primary" />
                        )}
                        <span className="text-xs text-foreground">
                          {imageUploading
                            ? "Envoi vers Cloudinary…"
                            : "Glissez une image ici ou cliquez pour choisir"}
                        </span>
                      </div>
                    )}
                  </div>
                  {imageError && (
                    <p role="alert" className="mb-2 text-xs text-red-400">
                      {imageError}
                    </p>
                  )}
                  <input
                    id="product-image"
                    type="url"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://res.cloudinary.com/..."
                    className="w-full border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <button type="submit" className="gold-button w-full">
                  {editingId ? "Enregistrer les modifications" : "Ajouter le produit"}
                  <PackagePlus size={16} />
                </button>

                {productNotice && (
                  <p className="text-xs text-primary flex items-center gap-1.5">
                    <Check size={14} /> {productNotice}
                  </p>
                )}
              </form>

              <div className="lg:col-span-3 space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <span className="eyebrow">
                    <span /> PRODUITS ENREGISTRÉS ({products.length})
                  </span>
                </div>

                {products.length === 0 ? (
                  <div className="border border-border bg-card p-10 text-center text-xs text-muted-foreground">
                    Aucun produit ajouté pour le moment. Utilisez le formulaire
                    pour créer votre premier produit.
                  </div>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {products.map((product) => (
                      <article
                        key={product.id}
                        className="border border-border bg-card flex flex-col"
                      >
                        {product.imageUrl && (
                          <div className="aspect-4/3 overflow-hidden bg-black">
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="p-5 flex-1 flex flex-col gap-2">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-serif text-2xl leading-tight m-0">
                              {product.name}
                            </h3>
                            <span className="text-xs font-semibold text-primary shrink-0">
                              {formatDzd(product.price)}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {product.description}
                          </p>
                          <div className="mt-auto pt-4 flex items-center gap-3 border-t border-border">
                            <button
                              type="button"
                              onClick={() => startEditProduct(product)}
                              className="flex items-center gap-1.5 text-[11px] text-primary hover:underline"
                            >
                              <Pencil size={13} /> Modifier
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(product.id)}
                              className="ml-auto flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-red-400"
                            >
                              <Trash2 size={13} /> Supprimer
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section Livraison */}
          <form
            onSubmit={handleSaveDelivery}
            className="border border-border bg-card p-8 md:p-10 space-y-8"
          >
            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-border pb-6">
              <div>
                <div className="eyebrow">
                  <span /> TARIFS & WILAYAS
                </div>
                <h2 className="mt-3 font-serif text-4xl">
                  Livraison <em>& gratuité.</em>
                </h2>
              </div>
              <button type="submit" className="gold-button">
                Enregistrer les tarifs <Truck size={16} />
              </button>
            </div>

            {deliverySaved && (
              <div className="border border-primary/40 bg-secondary px-4 py-3 text-xs text-primary flex items-center gap-2">
                <Check size={15} /> Tarifs de livraison et wilayas gratuites
                enregistrés.
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-3 items-end border border-border bg-background p-5">
              <div>
                <label
                  htmlFor="home-delivery"
                  className="block text-[10px] tracking-[2px] text-primary mb-2"
                >
                  TARIF PAR DÉFAUT DOMICILE (DA)
                </label>
                <input
                  id="home-delivery"
                  type="number"
                  min="0"
                  step="50"
                  value={delivery.defaultHomePrice}
                  onChange={(e) => {
                    setDelivery((prev) => ({
                      ...prev,
                      defaultHomePrice: Number(e.target.value),
                    }));
                    setDeliverySaved(false);
                  }}
                  className="w-full border border-border bg-card px-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="office-delivery"
                  className="block text-[10px] tracking-[2px] text-primary mb-2"
                >
                  TARIF PAR DÉFAUT BUREAU (DA)
                </label>
                <input
                  id="office-delivery"
                  type="number"
                  min="0"
                  step="50"
                  value={delivery.defaultOfficePrice}
                  onChange={(e) => {
                    setDelivery((prev) => ({
                      ...prev,
                      defaultOfficePrice: Number(e.target.value),
                    }));
                    setDeliverySaved(false);
                  }}
                  className="w-full border border-border bg-card px-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={applyDefaultsToAllWilayas}
                className="outline-button justify-center py-2.5"
              >
                Appliquer à toutes les wilayas
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="block text-[10px] tracking-[2px] text-primary">
                    TARIFS PAR WILAYA ({freeWilayaCount} GRATUITE
                    {freeWilayaCount > 1 ? "S" : ""})
                  </span>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Définissez le prix à domicile et au bureau pour chaque
                    wilaya, ou activez la livraison gratuite.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAllWilayasFree(true)}
                    className="border border-border px-3 py-1.5 text-[10px] tracking-[1.5px] text-primary hover:border-primary"
                  >
                    TOUT GRATUIT
                  </button>
                  <button
                    type="button"
                    onClick={() => setAllWilayasFree(false)}
                    className="border border-border px-3 py-1.5 text-[10px] tracking-[1.5px] text-muted-foreground hover:text-primary"
                  >
                    AUCUNE GRATUITE
                  </button>
                </div>
              </div>

              <div className="relative max-w-sm">
                <Search
                  size={14}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  type="text"
                  value={wilayaSearch}
                  onChange={(e) => setWilayaSearch(e.target.value)}
                  placeholder="Rechercher une wilaya (ex: 16 ou Alger)..."
                  aria-label="Rechercher une wilaya"
                  className="w-full border border-border bg-background pl-9 pr-4 py-2.5 text-xs text-foreground focus:border-primary focus:outline-none"
                />
              </div>

              <div className="border border-border bg-background max-h-[28rem] overflow-y-auto divide-y divide-border">
                <div className="hidden sm:grid sm:grid-cols-12 gap-3 px-4 py-2.5 text-[10px] tracking-[1.5px] text-primary bg-secondary sticky top-0 z-10">
                  <span className="col-span-4">WILAYA</span>
                  <span className="col-span-3">DOMICILE (DA)</span>
                  <span className="col-span-3">BUREAU (DA)</span>
                  <span className="col-span-2 text-right">GRATUITE</span>
                </div>
                {filteredWilayas.map((wilaya) => {
                  const rate = delivery.wilayaRates[wilaya.code] ?? {
                    homePrice: delivery.defaultHomePrice,
                    officePrice: delivery.defaultOfficePrice,
                    free: false,
                  };
                  return (
                    <div
                      key={wilaya.code}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center px-4 py-3 text-xs"
                    >
                      <div className="sm:col-span-4 font-medium text-foreground">
                        <span className="text-primary mr-2">{wilaya.code}</span>
                        {wilaya.name}
                      </div>
                      <div className="sm:col-span-3">
                        <label className="sm:hidden block text-[10px] text-muted-foreground mb-1">
                          Domicile (DA)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="50"
                          disabled={rate.free}
                          value={rate.free ? 0 : rate.homePrice}
                          onChange={(e) =>
                            updateWilayaRate(wilaya.code, {
                              homePrice: Number(e.target.value),
                            })
                          }
                          aria-label={`Livraison à domicile ${wilaya.name}`}
                          className="w-full border border-border bg-card px-3 py-1.5 text-xs text-foreground disabled:opacity-45 focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="sm:hidden block text-[10px] text-muted-foreground mb-1">
                          Bureau (DA)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="50"
                          disabled={rate.free}
                          value={rate.free ? 0 : rate.officePrice}
                          onChange={(e) =>
                            updateWilayaRate(wilaya.code, {
                              officePrice: Number(e.target.value),
                            })
                          }
                          aria-label={`Livraison au bureau ${wilaya.name}`}
                          className="w-full border border-border bg-card px-3 py-1.5 text-xs text-foreground disabled:opacity-45 focus:border-primary focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2 flex sm:justify-end">
                        <button
                          type="button"
                          aria-pressed={rate.free}
                          onClick={() =>
                            updateWilayaRate(wilaya.code, { free: !rate.free })
                          }
                          className={`inline-flex items-center gap-1.5 border px-3 py-1.5 text-[11px] transition-colors ${
                            rate.free
                              ? "border-primary bg-primary/15 text-primary"
                              : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground"
                          }`}
                        >
                          {rate.free && <Check size={12} />}
                          {rate.free ? "Gratuite" : "Standard"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </form>
        </section>
      )}

      <footer>
        <Link to="/" className="footer-brand">
          VELORA
        </Link>
        <span>L’élégance à chaque seconde.</span>
        <small>© 2026 Velora</small>
      </footer>
    </main>
  );
}

