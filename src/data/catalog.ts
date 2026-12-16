import { AudioTrack, Product } from '../types/store';

export const PAYPAL_BUSINESS_EMAIL = 'fluidmotion.tv@gmail.com';
export const SUPPORT_EMAIL = 'fluidmotion.tv@gmail.com';
export const COLLECTOR_SKU = 'fluid-motion-future-offline-collector-v1';

export const APPROVED_AUDIO_TRACKS: AudioTrack[] = [
  { id: 'dawn', title: 'Dawn audio', artist: 'Dawn Rainstar Milazzo', tuningHz: 528 },
];

const preview = (product: Omit<Product, 'availability' | 'fulfilment'>): Product => ({
  ...product,
  availability: 'preview',
  fulfilment: 'Preview only. The promised files or service details have not been verified for sale.',
});

export const PRODUCTS: Product[] = [
  {
    id: 'fluid-motion-offline-collector',
    sku: COLLECTOR_SKU,
    title: 'The Fluid Motion of the Future',
    subtitle: 'Offline Collector Edition · six chapters',
    description: 'A DRM-free reading package made from the completed six-chapter Fluid Motion book. Keep the PDF, EPUB and self-contained offline HTML edition on your own device.',
    priceUsd: 9,
    category: 'ebook',
    pedestalColor: '#D99B38',
    featuredInMall: true,
    availability: 'available',
    fulfilment: 'Manual digital delivery by the creator after the PayPal receipt is checked. No instant download or automatic account is created.',
    includes: ['Collector PDF', 'Reflowable EPUB', 'Self-contained offline HTML', 'Six chapters and reflection prompts', 'Personal use licence'],
  },
  preview({
    id: 'distinguished-thoughts', sku: 'distinguished-thoughts-preview', title: 'Distinguished Thoughts',
    subtitle: 'Book concept preview', description: 'An existing Fluid Motion title under review. Its complete paid files are not yet verified.', priceUsd: 27,
    category: 'ebook', pedestalColor: '#0EA5A4', featuredInMall: true, includes: ['Catalog preview'],
  }),
  preview({
    id: 'superpuff-book', sku: 'superpuff-book-preview', title: 'Superpuff the Magic Dragon',
    subtitle: 'Story edition preview', description: 'A place in the beachfront library for the Superpuff story edition. Sales stay off until the delivery package is checked.', priceUsd: 18,
    category: 'ebook', pedestalColor: '#8B5CF6', featuredInMall: true, includes: ['Catalog preview'],
  }),
  preview({
    id: 'nonary-solar-guide', sku: 'nonary-solar-guide-preview', title: 'The 36-Clock Nonary Solar Guide',
    subtitle: 'D9 time-system preview', description: 'A companion guide concept for the Dragon Nine time system. Not yet a verified paid download.', priceUsd: 9,
    category: 'ebook', pedestalColor: '#38BDF8', featuredInMall: true, includes: ['Catalog preview'],
  }),
  preview({
    id: 'coastal-zine', sku: 'coastal-zine-preview', title: 'Tauranganui Coastal Notes',
    subtitle: 'Pocket zine preview', description: 'Coastal notes and visual studies from the Fluid Motion world. The final distribution edition is still being checked.', priceUsd: 3,
    category: 'ebook', pedestalColor: '#34D399', featuredInMall: true, includes: ['Catalog preview'],
  }),
  preview({
    id: 'harmonic-audio-kit', sku: 'harmonic-audio-kit-preview', title: 'Tauranganui Harmonic Audio Creator Kit',
    subtitle: 'Audio collection preview', description: 'A future audio collection. Rights, contents and delivery files must be verified before this can be sold.', priceUsd: 54,
    category: 'audio', pedestalColor: '#F43F5E', featuredInMall: true, includes: ['Catalog preview'],
  }),
  preview({
    id: 'spatial-pavilion', sku: 'spatial-pavilion-enquiry', title: 'Bespoke Spatial Pavilion',
    subtitle: 'Commission conversation', description: 'Discuss a custom spatial experience with the creator. This is not an instant purchase or a raw-source software pack.', priceUsd: 5400,
    category: 'commission', pedestalColor: '#F59E0B', featuredInMall: false, includes: ['Scope by written agreement'],
  }),
  preview({
    id: 'virtual-waterpark', sku: 'virtual-waterpark-preview', title: 'Virtual Coastal Water Park',
    subtitle: 'Free in-browser world · no venue ticket', description: 'Explore the animated slide and Wave Pool Lab online. No real-world admission, booking or redemption is offered.', priceUsd: 0,
    category: 'experience', pedestalColor: '#0EA5E9', featuredInMall: false, includes: ['Browser experience'],
  }),
  preview({
    id: 'surf-equipment', sku: 'surf-equipment-preview', title: 'Coastal Surf Equipment Concepts',
    subtitle: 'Design gallery only', description: 'Concept boards and equipment are displayed as ideas. No physical stock, shipping or fulfilment is currently offered.', priceUsd: 0,
    category: 'equipment', pedestalColor: '#F97316', featuredInMall: false, includes: ['Design preview'],
  }),
];

export function buildCollectorCheckoutUrl(): string {
  const params = new URLSearchParams({
    cmd: '_xclick',
    business: PAYPAL_BUSINESS_EMAIL,
    item_name: 'The Fluid Motion of the Future — Offline Collector Edition',
    item_number: COLLECTOR_SKU,
    amount: '9.00',
    currency_code: 'USD',
    quantity: '1',
    no_shipping: '1',
    cancel_return: 'https://fluidmotiontv.site/',
  });
  return `https://www.paypal.com/cgi-bin/webscr?${params.toString()}`;
}

export function buildReceiptEmailUrl(): string {
  const subject = 'Offline Collector Edition — receipt for manual delivery';
  const body = [
    'Hello Tim,', '',
    'I have purchased The Fluid Motion of the Future — Offline Collector Edition ($9 USD).',
    'Please review my PayPal receipt and contact me about delivery.', '',
    'PayPal transaction ID:',
    'Delivery email address:', '',
    'I understand that this is manual digital delivery, not instant access.',
  ].join('\n');
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildEnquiryUrl(product?: Product): string {
  const subject = product ? `Fluid Motion enquiry — ${product.title}` : 'Fluid Motion TV enquiry';
  return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
}
