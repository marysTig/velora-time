export const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || "xhr9fllm";
export const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || "velora";

export interface UploadedImage {
  publicId: string;
  secureUrl: string;
  originalFilename: string;
  width: number;
  height: number;
  bytes: number;
  createdAt: string;
}

export async function uploadToCloudinary(file: File): Promise<UploadedImage> {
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

