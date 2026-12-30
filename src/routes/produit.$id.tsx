import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, Building2, Check, Home, Info } from "lucide-react";
import watch from "@/assets/velora-watch.jpg.asset.json";
import {
  ALGERIA_WILAYAS,
  formatDzd,
  getProductImages,
  loadProducts,
  type Product,
} from "@/lib/store";

const HOME_DELIVERY_FEE = 400;

export const Route = createFileRoute("/produit/$id")({
  head: () => ({
    meta: [
      { title: "VELORA — Détails du produit" },
      {
        name: "description",
        content: "Découvrez cette pièce Velora et configurez votre livraison.",
      },
    ],
  }),
  component: ProductLandingPage,
});

function ProductLandingPage() {
  const { id } = Route.useParams();
  const [loaded, setLoaded] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilayaCode, setWilayaCode] = useState("");
  const [commune, setCommune] = useState("");
  const [deliveryMode, setDeliveryMode] = useState<"" | "home" | "office">("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedNotice, setSubmittedNotice] = useState(false);

  useEffect(() => {
    const items = loadProducts();
    setProduct(items.find((item) => item.id === id) ?? null);
    setActiveImageIndex(0);
    setLoaded(true);
  }, [id]);

  const productImages = product ? getProductImages(product) : [];
  const activeImageUrl =
    productImages[activeImageIndex] || productImages[0] || watch.url;

  const deliveryFee = deliveryMode === "home" ? HOME_DELIVERY_FEE : 0;

  const selectedWilayaName =
    ALGERIA_WILAYAS.find((w) => w.code === wilayaCode)?.name ?? "";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim() || !wilayaCode || !deliveryMode) {
      setFormError(
        "Veuillez renseigner votre nom, numéro, wilaya et choisir un mode de livraison.",
      );
      setSubmittedNotice(false);
      return;
    }
    setFormError(null);
    setSubmittedNotice(true);
  }

  return (
    <main className="min-h-screen flex flex-col">
      <div className="announcement">LE TEMPS PASSE. L’ÉLÉGANCE RESTE.</div>

      <header className="header">
        <Link to="/" className="brand" aria-label="Velora, accueil">
          <img src="/VELORA.png" width="90" height="90" alt="Velora" />
          <span>
            VELORA<small>L’ÉLÉGANCE À CHAQUE SECONDE</small>
          </span>
        </Link>
        <Link to="/" className="header-order">
          <ArrowLeft size={16} /> Retour à la collection
        </Link>
      </header>

      <section className="section-wrap flex-1 w-full">
        {!loaded ? (
          <div className="border border-border bg-card p-12 text-center text-xs text-muted-foreground">
            Chargement du produit…
          </div>
        ) : !product ? (
          <div className="border border-border bg-card p-12 text-center space-y-5">
            <div className="eyebrow justify-center">
              <span /> PRODUIT INTROUVABLE
            </div>
            <h1 className="font-serif text-4xl tracking-normal">
              Cette pièce n’est plus disponible.
            </h1>
            <p className="text-xs text-muted-foreground">
              Le produit demandé n’existe pas ou a été retiré depuis l’espace
              admin.
            </p>
            <div className="pt-2">
              <Link to="/" className="gold-button">
                Retourner à l’accueil <ArrowLeft size={16} />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-10 lg:grid-cols-12 items-start">
            {/* Visuel & description produit */}
            <div className="lg:col-span-7 space-y-6">
              <div className="border border-border bg-card overflow-hidden">
                <div className="aspect-square bg-black">
                  <img
                    src={activeImageUrl}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              {productImages.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                  {productImages.map((imgUrl, idx) => (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImageIndex(idx)}
                      aria-label={`Afficher la photo ${idx + 1}`}
                      className={`aspect-square overflow-hidden border bg-black transition-colors ${
                        idx === activeImageIndex
                          ? "border-primary"
                          : "border-border opacity-70 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="space-y-4">
                <div className="eyebrow">
                  <span /> LA SÉLECTION VELORA
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-4">
                  <h1 className="font-serif text-4xl md:text-5xl tracking-normal m-0">
                    {product.name}
                  </h1>
                  <span className="font-serif text-3xl text-primary">
                    {formatDzd(product.price)}
                  </span>
                </div>
                <p className="text-xs leading-loose text-muted-foreground">
                  {product.description}
                </p>
              </div>
            </div>

            {/* Formulaire de commande */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-5 border border-border bg-card p-7 md:p-9 space-y-6"
            >
              <div>
                <div className="eyebrow">
                  <span /> COMMANDE
                </div>
                <h2 className="mt-3 font-serif text-3xl">
                  Commander <em>cette montre.</em>
                </h2>
                <p className="mt-2 text-xs text-muted-foreground">
                  Renseignez vos coordonnées et choisissez votre mode de
                  livraison (gratuite au bureau, {formatDzd(HOME_DELIVERY_FEE)} à
                  domicile).
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="order-fullname"
                    className="block text-[10px] tracking-[2px] text-primary mb-2"
                  >
                    NOM COMPLET
                  </label>
                  <input
                    id="order-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (submittedNotice) setSubmittedNotice(false);
                    }}
                    placeholder="Ex: Amine Benali"
                    className="w-full border border-border bg-background px-4 py-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="order-phone"
                    className="block text-[10px] tracking-[2px] text-primary mb-2"
                  >
                    NUMÉRO DE TÉLÉPHONE
                  </label>
                  <input
                    id="order-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (submittedNotice) setSubmittedNotice(false);
                    }}
                    placeholder="Ex: 0550 00 00 00"
                    className="w-full border border-border bg-background px-4 py-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="order-wilaya"
                    className="block text-[10px] tracking-[2px] text-primary mb-2"
                  >
                    WILAYA DE LIVRAISON *
                  </label>
                  <select
                    id="order-wilaya"
                    required
                    value={wilayaCode}
                    onChange={(e) => {
                      setWilayaCode(e.target.value);
                      if (formError) setFormError(null);
                      if (submittedNotice) setSubmittedNotice(false);
                    }}
                    className="w-full border border-border bg-background px-3.5 py-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  >
                    <option value="" disabled>
                      Choisir une wilaya…
                    </option>
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="order-commune"
                    className="block text-[10px] tracking-[2px] text-primary mb-2"
                  >
                    COMMUNE
                  </label>
                  <input
                    id="order-commune"
                    type="text"
                    required
                    value={commune}
                    onChange={(e) => {
                      setCommune(e.target.value);
                      if (submittedNotice) setSubmittedNotice(false);
                    }}
                    placeholder="Ex: Hydra, Bab Ezzouar..."
                    className="w-full border border-border bg-background px-4 py-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="block text-[10px] tracking-[2px] text-primary mb-2">
                  MODE DE LIVRAISON *
                </span>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    aria-pressed={deliveryMode === "home"}
                    onClick={() => {
                      setDeliveryMode("home");
                      if (formError) setFormError(null);
                    }}
                    className={`border p-4 text-left transition-colors ${
                      deliveryMode === "home"
                        ? "border-primary bg-primary/10"
                        : "border-border bg-background hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-foreground">
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`flex h-4 w-4 items-center justify-center border transition-colors ${
                            deliveryMode === "home"
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card"
                          }`}
                        >
                          {deliveryMode === "home" && <Check size={11} />}
                        </span>
                        <Home size={14} className="text-primary" /> À domicile
                      </span>
                      <span className="text-primary">
                        {formatDzd(HOME_DELIVERY_FEE)}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-pressed={deliveryMode === "office"}
                    onClick={() => {
                      setDeliveryMode("office");
                      if (formError) setFormError(null);
                    }}
                    className={`border p-4 text-left transition-colors ${
                      deliveryMode === "office"
                        ? "border-primary bg-primary/10"
                        : "border-border bg-background hover:border-primary/50"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-medium text-foreground">
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`flex h-4 w-4 items-center justify-center border transition-colors ${
                            deliveryMode === "office"
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-card"
                          }`}
                        >
                          {deliveryMode === "office" && <Check size={11} />}
                        </span>
                        <Building2 size={14} className="text-primary" /> Au
                        bureau
                      </span>
                      <span className="text-primary">Gratuite</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Récapitulatif des prix */}
              <div className="border border-border bg-background p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Produit ({product.name})</span>
                  <span className="text-foreground">
                    {formatDzd(product.price)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>
                    Livraison
                    {deliveryMode
                      ? ` (${deliveryMode === "home" ? "Domicile" : "Bureau"}${selectedWilayaName ? ` · ${selectedWilayaName}` : ""})`
                      : ""}
                  </span>
                  <span className="text-primary">
                    {!deliveryMode
                      ? "À sélectionner"
                      : deliveryFee === 0
                        ? "Gratuite"
                        : formatDzd(deliveryFee)}
                  </span>
                </div>
                <div className="border-t border-border pt-3 flex items-center justify-between text-sm font-semibold">
                  <span className="text-foreground">Total</span>
                  <span className="text-primary text-base">
                    {formatDzd(product.price + deliveryFee)}
                  </span>
                </div>
              </div>

              {formError && (
                <p role="alert" className="text-xs text-red-400">
                  {formError}
                </p>
              )}

              {submittedNotice && (
                <div
                  role="status"
                  className="border border-border bg-secondary p-4 text-xs text-muted-foreground flex items-start gap-3"
                >
                  <Info size={16} className="text-primary shrink-0 mt-0.5" />
                  <div>
                    <strong className="block text-primary text-[10px] tracking-[1.5px] mb-1">
                      OUVERTURE PROCHAINE DES COMMANDES
                    </strong>
                    La prise de commande en ligne n’est pas encore connectée ;
                    aucune demande n’a été envoyée pour le moment.
                  </div>
                </div>
              )}

              <button type="submit" className="gold-button w-full">
                Valider la demande <ArrowUpRight size={16} />
              </button>
            </form>
          </div>
        )}
      </section>

      <footer>
        <Link to="/" className="footer-brand">
          VELORA
        </Link>
        <span>L’élégance à chaque seconde.</span>
        <Link
          to="/admin"
          className="text-[9px] tracking-[1.5px] text-muted-foreground hover:text-primary"
        >
          ADMIN
        </Link>
        <small>© 2026 Velora</small>
      </footer>
    </main>
  );
}

