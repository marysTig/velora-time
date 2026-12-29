import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ArrowRight, Pause, Play, Menu, X, Gem, Clock3, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import watch from "@/assets/velora-watch.jpg.asset.json";
import {
  ALGERIA_WILAYAS,
  DEFAULT_DELIVERY_SETTINGS,
  formatDzd,
  loadDeliverySettings,
  loadProducts,
  type DeliverySettings,
  type Product,
} from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "VELORA — L’élégance à chaque seconde" },
    { name: "description", content: "Entrez dans l’univers Velora. Des montres au style affirmé, pour faire de chaque seconde un instant d’élégance." },
    { property: "og:title", content: "VELORA — L’élégance à chaque seconde" },
    { property: "og:description", content: "Découvrez l’univers des montres Velora." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

function Index() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [menu, setMenu] = useState(false);
  const [contact, setContact] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [delivery, setDelivery] = useState<DeliverySettings>(DEFAULT_DELIVERY_SETTINGS);
  useEffect(() => {
    setReady(true);
    setProducts(loadProducts());
    setDelivery(loadDeliverySettings());
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void video.current?.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  }, []);
  function toggleVideo() {
    if (playing) { video.current?.pause(); setPlaying(false); }
    else { void video.current?.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
  }
  return (
    <main>
      <div className="announcement">LE TEMPS PASSE. L’ÉLÉGANCE RESTE.</div>
      <header className="header">
        <a href="#" className="brand" aria-label="Velora, accueil"><img src="/VELORA.png" width="90" height="90" alt="Velora" fetchPriority="high" /><span>VELORA<small>L’ÉLÉGANCE À CHAQUE SECONDE</small></span></a>
        <nav className={menu ? "navigation is-open" : "navigation"} aria-label="Navigation principale">
          <a href="#collection" onClick={() => setMenu(false)}>La collection</a>
          <a href="#maison" onClick={() => setMenu(false)}>L’esprit Velora</a>
          <Link to="/upload" onClick={() => setMenu(false)}>Studio média</Link>
          <button onClick={() => { setContact(true); setMenu(false); }}>Nous contacter</button>
        </nav>
        <button className="header-order" onClick={() => setContact(true)}>Trouver ma montre <ArrowUpRight size={16} /></button>
        <button className="menu-toggle" aria-label={menu ? "Fermer le menu" : "Ouvrir le menu"} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="film-background">
          <video ref={video} src="/document_5841629738489094896.mp4" poster={watch.url} muted loop playsInline preload="auto" aria-label="Présentation de la montre Velora" />
        </div>
        <div className="hero-shade" />
        <div className="hero-content">
          <div className="eyebrow"><span /> L’UNIVERS VELORA</div>
          <h1 id="hero-title">L’élégance<br />à chaque<br /><em>seconde.</em></h1>
          <p>Plus qu’une montre, une signature.<br />Le détail qui fait toute la différence.</p>
          <a className="gold-button" href="#collection">Découvrir la collection <ArrowUpRight size={18} /></a>
          <div className="hero-caption"><span className="fine-line" /> POUR CEUX QUI NE LAISSENT RIEN AU HASARD.</div>
        </div>
        <div className="film-label"><span className="live-dot" /> VELORA, EN MOUVEMENT</div>
        {ready && <button className="video-toggle" onClick={toggleVideo} aria-label={playing ? "Mettre la vidéo en pause" : "Lire la vidéo"}>{playing ? <Pause size={14} /> : <Play size={14} />}<span>{playing ? "PAUSE" : "LECTURE"}</span></button>}
        <a href="#collection" className="scroll-hint">DÉCOUVRIR <span>↓</span></a>
      </section>

      <div className="values-strip"><span><Gem size={17} /> UNE ALLURE DISTINCTIVE</span><i /><span><Clock3 size={17} /> LE TEMPS, AUTREMENT</span><i /><span><Sparkles size={17} /> L’ÉLÉGANCE AU QUOTIDIEN</span></div>

      <section id="collection" className="collection section-wrap">
        <div className="section-heading"><div><div className="eyebrow">LA SÉLECTION VELORA</div><h2>Votre temps.<br /><em>Votre signature.</em></h2></div><p>Une présence discrète. Un style qui s’affirme.<br />Découvrez la montre qui vous ressemble.</p></div>
        <div className="featured-watch">
          <div className="watch-picture"><img src={watch.url} alt="Montre présentée dans la vidéo Velora, cadran noir et bracelet métallique" width="464" height="832" loading="lazy" /><span>EN LUMIÈRE</span></div>
          <div className="watch-copy"><div className="eyebrow">LE SENS DU DÉTAIL</div><h3>Le caractère.<br />Sans compromis.</h3><p>Un cadran sombre, des reflets subtils et une silhouette qui attire le regard. Une nouvelle façon de marquer votre temps.</p><div className="watch-details"><span>CADRAN NOIR</span><span>BRACELET MÉTALLIQUE</span></div><button className="outline-button" onClick={() => setContact(true)}>Découvrir cette montre <ArrowUpRight size={17} /></button><small>Prix et disponibilité sur demande.</small></div>
        </div>
        {products.length > 0 && (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <article key={product.id} className="border border-border bg-card flex flex-col">
                <div className="aspect-4/3 overflow-hidden bg-black">
                  <img src={product.imageUrl || watch.url} alt={product.name} className="h-full w-full object-cover" loading="lazy" />
                </div>
                <div className="p-6 flex flex-col gap-3 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-serif text-2xl leading-tight m-0">{product.name}</h3>
                    <span className="text-xs font-semibold text-primary shrink-0">{formatDzd(product.price)}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">{product.description}</p>
                  <button className="outline-button mt-auto" onClick={() => setContact(true)}>
                    Découvrir cette montre <ArrowUpRight size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="mt-8 border border-border bg-card px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
          <span>
            Livraison à domicile : <strong className="text-foreground">{formatDzd(delivery.homeDeliveryPrice)}</strong> · Au bureau : <strong className="text-foreground">{formatDzd(delivery.officeDeliveryPrice)}</strong>
          </span>
          {delivery.freeDeliveryWilayas.length > 0 && (
            <span className="text-primary">
              Livraison gratuite :{" "}
              {delivery.freeDeliveryWilayas
                .map((code) => ALGERIA_WILAYAS.find((w) => w.code === code)?.name ?? code)
                .join(", ")}
            </span>
          )}
        </div>
      </section>

      <section id="maison" className="maison"><div className="eyebrow">L’ESPRIT VELORA</div><h2>Certains portent une montre.<br /><em>D’autres portent une distinction.</em></h2><p>Nous croyons que l’élégance se trouve dans les détails.<br />Dans un geste, une allure, une seconde. Velora accompagne<br className="desktop-break" /> ceux qui font de chaque instant leur signature.</p><button className="text-button" onClick={() => setContact(true)}>Entrez dans l’univers Velora <ArrowRight size={17} /></button></section>
      <footer><a href="#" className="footer-brand">VELORA</a><span>L’élégance à chaque seconde.</span><Link to="/admin" className="text-[9px] tracking-[1.5px] text-muted-foreground hover:text-primary">ADMIN</Link><button onClick={() => setContact(true)}>Nous contacter <ArrowUpRight size={14} /></button><small>© 2026 Velora</small></footer>
      <Dialog open={contact} onOpenChange={setContact}><DialogContent className="contact-dialog"><div className="eyebrow">VOTRE PROCHAINE SIGNATURE</div><DialogTitle>Choisir votre montre Velora</DialogTitle><DialogDescription>Vous souhaitez connaître le prix, la disponibilité ou obtenir un conseil ?</DialogDescription><div className="connection-note"><span>OUVERTURE PROCHAINE DES COMMANDES</span><p>Cette page est une présentation. Le contact et les commandes ne sont pas encore connectés ; aucune demande n’est envoyée.</p></div><button className="gold-button" onClick={() => { setContact(false); document.getElementById("collection")?.scrollIntoView({ behavior: "smooth" }); }}>Voir la sélection <ArrowRight size={17} /></button></DialogContent></Dialog>
    </main>
  );
}
