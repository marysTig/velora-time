export interface Wilaya {
  code: string;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  imageUrl?: string;
  imageUrls?: string[];
  createdAt: string;
}

export function getProductImages(product: Product): string[] {
  if (Array.isArray(product.imageUrls) && product.imageUrls.length > 0) {
    return product.imageUrls;
  }
  return product.imageUrl ? [product.imageUrl] : [];
}

export interface WilayaDeliveryRate {
  homePrice: number;
  officePrice: number;
  free: boolean;
}

export interface DeliverySettings {
  defaultHomePrice: number;
  defaultOfficePrice: number;
  wilayaRates: Record<string, WilayaDeliveryRate>;
}

export const ALGERIA_WILAYAS: Wilaya[] = [
  { code: "01", name: "Adrar" },
  { code: "02", name: "Chlef" },
  { code: "03", name: "Laghouat" },
  { code: "04", name: "Oum El Bouaghi" },
  { code: "05", name: "Batna" },
  { code: "06", name: "Béjaïa" },
  { code: "07", name: "Biskra" },
  { code: "08", name: "Béchar" },
  { code: "09", name: "Blida" },
  { code: "10", name: "Bouira" },
  { code: "11", name: "Tamanrasset" },
  { code: "12", name: "Tébessa" },
  { code: "13", name: "Tlemcen" },
  { code: "14", name: "Tiaret" },
  { code: "15", name: "Tizi Ouzou" },
  { code: "16", name: "Alger" },
  { code: "17", name: "Djelfa" },
  { code: "18", name: "Jijel" },
  { code: "19", name: "Sétif" },
  { code: "20", name: "Saïda" },
  { code: "21", name: "Skikda" },
  { code: "22", name: "Sidi Bel Abbès" },
  { code: "23", name: "Annaba" },
  { code: "24", name: "Guelma" },
  { code: "25", name: "Constantine" },
  { code: "26", name: "Médéa" },
  { code: "27", name: "Mostaganem" },
  { code: "28", name: "M'Sila" },
  { code: "29", name: "Mascara" },
  { code: "30", name: "Ouargla" },
  { code: "31", name: "Oran" },
  { code: "32", name: "El Bayadh" },
  { code: "33", name: "Illizi" },
  { code: "34", name: "Bordj Bou Arréridj" },
  { code: "35", name: "Boumerdès" },
  { code: "36", name: "El Tarf" },
  { code: "37", name: "Tindouf" },
  { code: "38", name: "Tissemsilt" },
  { code: "39", name: "El Oued" },
  { code: "40", name: "Khenchela" },
  { code: "41", name: "Souk Ahras" },
  { code: "42", name: "Tipaza" },
  { code: "43", name: "Mila" },
  { code: "44", name: "Aïn Defla" },
  { code: "45", name: "Naâma" },
  { code: "46", name: "Aïn Témouchent" },
  { code: "47", name: "Ghardaïa" },
  { code: "48", name: "Relizane" },
  { code: "49", name: "Timimoun" },
  { code: "50", name: "Bordj Badji Mokhtar" },
  { code: "51", name: "Ouled Djellal" },
  { code: "52", name: "Béni Abbès" },
  { code: "53", name: "In Salah" },
  { code: "54", name: "In Guezzam" },
  { code: "55", name: "Touggourt" },
  { code: "56", name: "Djanet" },
  { code: "57", name: "El M'Ghair" },
  { code: "58", name: "El Meniaa" },
];

const PRODUCTS_STORAGE_KEY = "velora_products";
const DELIVERY_STORAGE_KEY = "velora_delivery_settings";

export function buildDefaultWilayaRates(
  homePrice = 600,
  officePrice = 400,
  freeCodes: string[] = [],
): Record<string, WilayaDeliveryRate> {
  const freeSet = new Set(freeCodes);
  const rates: Record<string, WilayaDeliveryRate> = {};
  for (const w of ALGERIA_WILAYAS) {
    rates[w.code] = {
      homePrice,
      officePrice,
      free: freeSet.has(w.code),
    };
  }
  return rates;
}

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettings = {
  defaultHomePrice: 600,
  defaultOfficePrice: 400,
  wilayaRates: buildDefaultWilayaRates(600, 400),
};

export function loadProducts(): Product[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(PRODUCTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Product[]) : [];
  } catch {
    return [];
  }
}

export function saveProducts(products: Product[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadDeliverySettings(): DeliverySettings {
  if (typeof window === "undefined") return DEFAULT_DELIVERY_SETTINGS;
  try {
    const raw = localStorage.getItem(DELIVERY_STORAGE_KEY);
    if (!raw) return DEFAULT_DELIVERY_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<DeliverySettings> & {
      homeDeliveryPrice?: number;
      officeDeliveryPrice?: number;
      freeDeliveryWilayas?: string[];
    };

    const defaultHomePrice =
      typeof parsed.defaultHomePrice === "number"
        ? parsed.defaultHomePrice
        : typeof parsed.homeDeliveryPrice === "number"
          ? parsed.homeDeliveryPrice
          : DEFAULT_DELIVERY_SETTINGS.defaultHomePrice;

    const defaultOfficePrice =
      typeof parsed.defaultOfficePrice === "number"
        ? parsed.defaultOfficePrice
        : typeof parsed.officeDeliveryPrice === "number"
          ? parsed.officeDeliveryPrice
          : DEFAULT_DELIVERY_SETTINGS.defaultOfficePrice;

    const baseRates = buildDefaultWilayaRates(
      defaultHomePrice,
      defaultOfficePrice,
      Array.isArray(parsed.freeDeliveryWilayas) ? parsed.freeDeliveryWilayas : [],
    );

    if (parsed.wilayaRates && typeof parsed.wilayaRates === "object") {
      for (const w of ALGERIA_WILAYAS) {
        const saved = parsed.wilayaRates[w.code];
        if (saved && typeof saved === "object") {
          baseRates[w.code] = {
            homePrice:
              typeof saved.homePrice === "number"
                ? Math.max(0, saved.homePrice)
                : defaultHomePrice,
            officePrice:
              typeof saved.officePrice === "number"
                ? Math.max(0, saved.officePrice)
                : defaultOfficePrice,
            free: Boolean(saved.free),
          };
        }
      }
    }

    return {
      defaultHomePrice,
      defaultOfficePrice,
      wilayaRates: baseRates,
    };
  } catch {
    return DEFAULT_DELIVERY_SETTINGS;
  }
}

export function saveDeliverySettings(settings: DeliverySettings): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DELIVERY_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatDzd(amount: number): string {
  return `${new Intl.NumberFormat("fr-DZ").format(amount)} DA`;
}
