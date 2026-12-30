import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  PackagePlus,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { uploadToCloudinary } from "@/lib/cloudinary";
import {
  formatDzd,
  getProductImages,
  loadProducts,
  saveProducts,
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
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [imageDragging, setImageDragging] = useState(false);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [productNotice, setProductNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(ADMIN_SESSION_KEY) === "1") {
        setUnlocked(true);
      }
    } catch {
      // Ignore storage errors
    }
    setProducts(loadProducts());
  }, []);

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
    setImageUrls([]);
    setImageUrlInput("");
    setImageError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleProductImageFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (files.length === 0) {
      setImageError("Veuillez sélectionner uniquement des fichiers image.");
      return;
    }

    setImageError(null);
    setImageUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const uploaded = await uploadToCloudinary(file);
        uploadedUrls.push(uploaded.secureUrl);
      }
      setImageUrls((prev) => [...prev, ...uploadedUrls]);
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

  function addManualImageUrl() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    setImageUrls((prev) => [...prev, trimmed]);
    setImageUrlInput("");
  }

  function removeProductImageAt(index: number) {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const numericPrice = Number(price);
    const trimmedDescription = description.trim();
    const pendingManual = imageUrlInput.trim();
    const finalImages = pendingManual
      ? [...imageUrls, pendingManual]
      : [...imageUrls];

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
              imageUrl: finalImages[0],
              imageUrls: finalImages,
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
        imageUrl: finalImages[0],
        imageUrls: finalImages,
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
    setImageUrls(getProductImages(product));
    setImageUrlInput("");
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
              Entrez le code d’accès pour gérer les produits de la boutique.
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
                    PHOTOS DU PRODUIT ({imageUrls.length})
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
                      multiple
                      className="hidden"
                      onChange={(e) =>
                        void handleProductImageFiles(e.target.files)
                      }
                    />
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
                          : "Glissez une ou plusieurs photos ici, ou cliquez pour choisir"}
                      </span>
                    </div>
                  </div>
                  {imageUrls.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 mb-3">
                      {imageUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="relative border border-border bg-black aspect-square overflow-hidden"
                        >
                          <img
                            src={url}
                            alt={`Photo ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                          {idx === 0 && (
                            <span className="absolute bottom-1 left-1 bg-background/85 px-1.5 py-0.5 text-[9px] text-primary">
                              Principale
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => removeProductImageAt(idx)}
                            aria-label={`Retirer la photo ${idx + 1}`}
                            className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center bg-background/85 text-foreground hover:text-red-400"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {imageError && (
                    <p role="alert" className="mb-2 text-xs text-red-400">
                      {imageError}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <input
                      id="product-image"
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Ou coller une URL (https://res.cloudinary.com/...)"
                      className="w-full border border-border bg-background px-3.5 py-2 text-xs text-foreground focus:border-primary focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={addManualImageUrl}
                      className="border border-border px-3 py-2 text-[10px] tracking-[1px] text-primary hover:border-primary shrink-0"
                    >
                      AJOUTER
                    </button>
                  </div>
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
                    {products.map((product) => {
                      const images = getProductImages(product);
                      return (
                        <article
                          key={product.id}
                          className="border border-border bg-card flex flex-col"
                        >
                          {images[0] && (
                            <div className="aspect-4/3 overflow-hidden bg-black relative">
                              <img
                                src={images[0]}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                              {images.length > 1 && (
                                <span className="absolute bottom-2 right-2 border border-border bg-background/85 px-2 py-0.5 text-[10px] text-primary">
                                  {images.length} photos
                                </span>
                              )}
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
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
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

