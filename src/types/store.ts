export type ProductAvailability = 'available' | 'preview' | 'enquiry';
export type ProductCategory = 'ebook' | 'audio' | 'commission' | 'experience' | 'equipment';

export interface Product {
  id: string;
  sku: string;
  title: string;
  subtitle: string;
  description: string;
  priceUsd: number;
  category: ProductCategory;
  pedestalColor: string;
  featuredInMall: boolean;
  availability: ProductAvailability;
  fulfilment: string;
  includes: string[];
}
export interface CartItem { product: Product; quantity: number; }
export interface AudioTrack {
  id: string;
  title: string;
  artist: string;
  tuningHz: 432 | 528;
}
export interface DomainProfile { id: string; label: string; url: string; }
