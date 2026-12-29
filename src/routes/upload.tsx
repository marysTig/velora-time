import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";

const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "xhr9fllm";
const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "velora";
const STORAGE_KEY = "velora_cloudinary_uploads";

interface UploadedImage {
  publicId: string;
  secureUrl: string;
  originalFilename: string;
  width: number;
  height: number;
  bytes: number;
  createdAt: string;
}

export const Route = createFileRoute("/upload")({
  head: () => ({
    meta: [
      { title: "VELORA — Importer des images" },
      {
        name: "description",
        content: "Espace d'importation d'images Velora vers Cloudinary.",
      },
    ],
  }),
  component: UploadPage,
});

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

async function uploadToCloudinary(file: File): Promise<UploadedImage> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    { method: "POST", body: formData },
  );

  const data = (await response.json()) as {
    public_id?: string;
    secure_url?: string;
    original_filename?: string;
    width?: number;
    height?: number;
    bytes?: number;
    created_at?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.secure_url || !data.public_id) {
    throw new Error(
      data.error?.message ?? "Échec de l’envoi vers Cloudinary.",
    );
  }

  return {
    publicId: data.public_id,
    secureUrl: data.secure_url,
    originalFilename: data.original_filename ?? file.name,
    width: data.width ?? 0,
    height: data.height ?? 0,
    bytes: data.bytes ?? file.size,
    createdAt: data.created_at ?? new Date().toISOString(),
  };
}

function UploadPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [images, setImages] = useState<UploadedImage[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setImages(JSON.parse(saved) as UploadedImage[]);
    } catch {
      // Ignore invalid localStorage state
    }
  }, []);

  function saveImages(next: UploadedImage[]) {
    setImages(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  async function handleFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/"),
    );
    if (files.length === 0) {
      setError("Veuillez sélectionner uniquement des fichiers image.");
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const uploaded: UploadedImage[] = [];
      for (const file of files) {
        const result = await uploadToCloudinary(file);
        uploaded.push(result);
      }
      saveImages([...uploaded, ...images]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue lors de l’envoi.",
      );
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function copyUrl(item: UploadedImage) {
    await navigator.clipboard.writeText(item.secureUrl);
    setCopiedId(item.publicId);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function removeItem(publicId: string) {
    saveImages(images.filter((img) => img.publicId !== publicId));
  }

  return (
    <main className="min-h-screen flex flex-col">
      <div className="announcement">
        CLOUDINARY · CLOUD {CLOUDINARY_CLOUD_NAME.toUpperCase()} · PRESET{" "}
        {CLOUDINARY_UPLOAD_PRESET.toUpperCase()}
      </div>

      <header className="header">
        <Link to="/" className="brand" aria-label="Velora, accueil">
          <img src="/VELORA.png" width="90" height="90" alt="Velora" />
          <span>
            VELORA<small>L’ÉLÉGANCE À CHAQUE SECONDE</small>
          </span>
        </Link>
        <Link to="/" className="header-order">
          <ArrowLeft size={16} /> Retour à la vitrine
        </Link>
      </header>

      <section className="section-wrap flex-1 w-full">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              <span /> STUDIO MÉDIA
            </div>
            <h2>
              Importer vos
              <br />
              <em>visuels.</em>
            </h2>
          </div>
          <p>
            Envoyez vos photographies directement sur Cloudinary (preset{" "}
            <code>{CLOUDINARY_UPLOAD_PRESET}</code>) et copiez leurs liens
            sécurisés.
          </p>
        </div>

        <div
          role="button"
          tabIndex={0}
          onClick={() => !uploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            void handleFiles(e.dataTransfer.files);
          }}
          className={`border p-12 text-center transition-colors cursor-pointer bg-card ${
            dragging ? "border-primary bg-secondary" : "border-border"
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center border border-border text-primary">
            {uploading ? (
              <Loader2 size={24} className="animate-spin" />
            ) : (
              <ImagePlus size={24} />
            )}
          </div>
          <p className="font-serif text-3xl text-foreground">
            {uploading
              ? "Envoi vers Cloudinary en cours…"
              : "Glissez vos images ici"}
          </p>
          <p className="mt-3 text-xs text-muted-foreground">
            PNG, JPG, WebP — ou cliquez pour parcourir vos fichiers
          </p>
          <div className="mt-7 flex justify-center">
            <span className="gold-button">
              {uploading ? "Importation…" : "Choisir des images"}{" "}
              <Upload size={16} />
            </span>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 border border-red-500/40 bg-red-950/30 px-5 py-4 text-xs text-red-200"
          >
            {error}
          </div>
        )}

        {images.length > 0 && (
          <div className="mt-14">
            <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
              <span className="eyebrow">
                <span /> IMAGES IMPORTÉES ({images.length})
              </span>
              <button
                type="button"
                onClick={() => saveImages([])}
                className="text-xs text-muted-foreground hover:text-primary"
              >
                Vider l’historique local
              </button>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {images.map((item) => (
                <article
                  key={item.publicId}
                  className="border border-border bg-card flex flex-col"
                >
                  <div className="aspect-4/3 overflow-hidden bg-black">
                    <img
                      src={item.secureUrl}
                      alt={item.originalFilename}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-5 flex flex-col gap-3 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-foreground truncate">
                        {item.originalFilename}
                      </p>
                      <button
                        type="button"
                        onClick={() => removeItem(item.publicId)}
                        aria-label={`Retirer ${item.originalFilename}`}
                        className="text-muted-foreground hover:text-primary shrink-0"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <p className="text-[11px] text-muted-foreground">
                      {item.width} × {item.height} · {formatBytes(item.bytes)}
                    </p>
                    <div className="mt-auto pt-2 flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={item.secureUrl}
                        aria-label="URL Cloudinary"
                        className="w-full border border-border bg-background px-2.5 py-2 text-[11px] text-muted-foreground"
                      />
                      <button
                        type="button"
                        onClick={() => void copyUrl(item)}
                        className="border border-border px-3 py-2 text-primary hover:border-primary shrink-0"
                        aria-label="Copier l’URL"
                      >
                        {copiedId === item.publicId ? (
                          <Check size={14} />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}
      </section>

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

