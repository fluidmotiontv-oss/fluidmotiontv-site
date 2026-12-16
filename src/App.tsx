import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  ExternalLink,
  Eye,
  Mail,
  Menu,
  Minus,
  PackageCheck,
  Pause,
  Play,
  Plus,
  ShoppingBag,
  Waves,
  X,
} from 'lucide-react';
import { Mall3DScene } from './components/Mall3DScene';
import { WavePoolLab } from './components/WavePoolLab';
import {
  buildCollectorCheckoutUrl,
  buildEnquiryUrl,
  buildReceiptEmailUrl,
  PRODUCTS,
  SUPPORT_EMAIL,
} from './data/catalog';
import { Product } from './types/store';

const collector = PRODUCTS[0];
const checkoutUrl = buildCollectorCheckoutUrl();

function webGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

function ProductArtwork({ product, large = false }: { product: Product; large?: boolean }) {
  return (
    <div
      className={`product-art product-art-${product.category} ${large ? 'product-art-large' : ''}`}
      style={{ '--product-color': product.pedestalColor } as React.CSSProperties}
      aria-hidden="true"
    >
      <span className="art-orbit art-orbit-one" />
      <span className="art-orbit art-orbit-two" />
      <div className="art-object">
        <div className="art-object-face">
          <span>FLUID MOTION TV</span>
          <strong>{product.title}</strong>
          <small>{product.category === 'ebook' ? 'DRAGON NINE EDITIONS' : product.subtitle}</small>
        </div>
      </div>
      <span className="art-shadow" />
      <span className="art-coordinate">54° / 09′</span>
    </div>
  );
}

function EntranceArt({ kind }: { kind: 'fern' | 'aquarium' }) {
  return (
    <svg className={`entrance-art entrance-art-${kind}`} viewBox="0 0 640 360" role="img" aria-label={kind === 'fern' ? 'A fern-framed coastal tunnel' : 'An illuminated aquarium tunnel'}>
      <defs>
        <linearGradient id={`${kind}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={kind === 'fern' ? '#78968a' : '#153b4b'} />
          <stop offset="1" stopColor={kind === 'fern' ? '#d6be86' : '#0b7782'} />
        </linearGradient>
        <radialGradient id={`${kind}-light`}>
          <stop offset="0" stopColor="#f3f1e6" stopOpacity=".9" />
          <stop offset="1" stopColor="#f3f1e6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="360" fill={`url(#${kind}-sky)`} />
      <ellipse cx="320" cy="174" rx="210" ry="170" fill={`url(#${kind}-light)`} opacity=".45" />
      <path d="M0 360V250Q90 46 250 32H390Q550 46 640 250V360H540V260Q466 108 376 96H264Q174 108 100 260V360Z" fill="#1f2926" opacity=".92" />
      <path d="M100 360V260Q174 108 264 96H376Q466 108 540 260V360" fill="none" stroke="#d6c38e" strokeWidth="3" opacity=".7" />
      <path d="M152 360V272Q208 148 278 138H362Q432 148 488 272V360" fill="none" stroke="#e8dfc4" strokeWidth="2" opacity=".55" />
      <path d="M212 360V284Q252 192 294 186H346Q388 192 428 284V360" fill="none" stroke="#e8dfc4" strokeWidth="1.5" opacity=".4" />
      {kind === 'fern' ? (
        <g fill="none" stroke="#7fa482" strokeLinecap="round">
          {[0, 1, 2, 3].map((n) => <path key={`l${n}`} d={`M${48 + n * 28} ${330 - n * 40}Q${65 + n * 35} ${190 - n * 15} ${156 + n * 26} ${122 + n * 4}`} strokeWidth={8 - n} />)}
          {[0, 1, 2, 3].map((n) => <path key={`r${n}`} d={`M${592 - n * 28} ${330 - n * 40}Q${575 - n * 35} ${190 - n * 15} ${484 - n * 26} ${122 + n * 4}`} strokeWidth={8 - n} />)}
          <path d="M238 360Q320 284 402 360" stroke="#d6c38e" strokeWidth="2" />
        </g>
      ) : (
        <g fill="none" stroke="#a4e2df">
          <path d="M0 278Q120 244 224 278T448 278T640 270" opacity=".6" />
          <path d="M0 300Q112 272 224 302T448 300T640 292" opacity=".35" />
          {[90, 174, 456, 538].map((x, i) => <g key={x} transform={`translate(${x} ${190 + (i % 2) * 36})`}><path d="M-22 0Q0-18 22 0Q0 18-22 0ZM22 0L36-12V12Z" fill="#a4e2df" opacity=".55" /><circle cx="-10" cy="-3" r="2" fill="#1f2926" /></g>)}
        </g>
      )}
    </svg>
  );
}

function StaticBeachfront() {
  return (
    <div className="static-beachfront">
      <div className="static-sun" />
      <div className="static-mountain static-mountain-one" />
      <div className="static-mountain static-mountain-two" />
      <div className="static-water"><span /><span /><span /></div>
      <div className="static-pier" />
      <a href="#catalog" className="static-catalog-link">Open the catalog <ArrowDown size={16} /></a>
    </div>
  );
}

function Overlay({ children, label, onClose, side = false }: { children: React.ReactNode; label: string; onClose: () => void; side?: boolean }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
      if (event.key === 'Tab') {
        const panel = closeRef.current?.closest('[role="dialog"]');
        const focusable = panel?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,[tabindex="0"]');
        if (!focusable?.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('overlay-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('overlay-open');
      previous?.focus();
    };
  }, []);
  return (
    <div className="overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={side ? 'overlay-panel cart-panel' : 'overlay-panel product-panel'} role="dialog" aria-modal="true" aria-label={label}>
        <button ref={closeRef} className="icon-button overlay-close" type="button" onClick={onClose} aria-label={`Close ${label}`}><X size={21} /></button>
        {children}
      </section>
    </div>
  );
}

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [focusTick, setFocusTick] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [inCart, setInCart] = useState(false);
  const [kombuchaOpen, setKombuchaOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [checkoutOpened, setCheckoutOpened] = useState(false);
  const [supported] = useState(webGLAvailable);
  const [reducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [graphicsEnabled, setGraphicsEnabled] = useState(() => supported && !reducedMotion);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const showProduct = (product: Product) => {
    setSelectedProduct(product);
    setSelectedProductId(product.id);
  };
  const addCollector = () => {
    setInCart(true);
    setSelectedProduct(null);
    setCartOpen(true);
    setNotice('Collector Edition added. Checkout opens PayPal in a new tab.');
  };
  const focusInMall = (product: Product) => {
    setSelectedProduct(null);
    setSelectedProductId(product.id);
    setFocusTick((value) => value + 1);
    document.getElementById('beachfront')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };
  const closeMenuAndGo = () => setMenuOpen(false);

  return (
    <>
      <a className="skip-link" href="#main">Skip to shop content</a>
      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="Fluid Motion TV home">
          <span className="wordmark-symbol"><Waves size={23} /></span>
          <span>FLUID MOTION TV<small>DRAGON NINE · TAURANGANUI</small></span>
        </a>
        <nav className={`main-nav ${menuOpen ? 'main-nav-open' : ''}`} aria-label="Main navigation">
          <a href="#beachfront" onClick={closeMenuAndGo}>Beachfront</a>
          <a href="#catalog" onClick={closeMenuAndGo}>Objects & books</a>
          <a href="#wave-lab" onClick={closeMenuAndGo}>Wave Pool Lab</a>
          <a href="#entrances" onClick={closeMenuAndGo}>Three worlds</a>
        </nav>
        <div className="header-actions">
          <button className="menu-button icon-button" type="button" onClick={() => setMenuOpen((value) => !value)} aria-expanded={menuOpen} aria-label="Toggle navigation">{menuOpen ? <X /> : <Menu />}</button>
          <button className="cart-button" type="button" onClick={() => setCartOpen(true)} aria-label={`Open bag, ${inCart ? 1 : 0} items`}><ShoppingBag size={18} /><span>Bag</span><strong>{inCart ? 1 : 0}</strong></button>
        </div>
      </header>

      <main id="main">
        <section className="hero" id="top">
          <div className="hero-copy">
            <p className="kicker">A COASTAL MALL FOR INDEPENDENT WORLDS</p>
            <h1>Keep the book.<br /><em>Visit the wave.</em></h1>
            <p className="hero-intro">A working beachfront for Fluid Motion books, sound and spatial experiments. One finished collector edition is available today; the rest are honest previews.</p>
            <div className="hero-actions">
              <button className="button button-primary" type="button" onClick={() => showProduct(collector)}>Collect the six-chapter edition <ArrowRight size={17} /></button>
              <a className="text-link" href="./collector-sample.html" target="_blank" rel="noreferrer">Read the free opening chapter <ExternalLink size={14} /></a>
            </div>
          </div>
          <div className="hero-aside">
            <span>01 / 09</span>
            <p>THE FLUID MOTION<br />OF THE FUTURE</p>
            <strong>$9 USD</strong>
            <small>PDF · EPUB · OFFLINE HTML</small>
          </div>
          <a href="#beachfront" className="scroll-cue" aria-label="Scroll to the 3D beachfront"><ArrowDown /></a>
        </section>

        <section className="beachfront" id="beachfront" aria-label="Interactive 3D beachfront mall">
          <div className="world-topline">
            <span>FLOWTOUCH / VIRTUAL TAURANGANUI</span>
            <button type="button" className="graphics-toggle" disabled={!supported} onClick={() => setGraphicsEnabled((value) => !value)} aria-pressed={graphicsEnabled}>
              {graphicsEnabled ? <Pause size={14} /> : <Play size={14} />}
              {!supported ? '2D catalog mode' : graphicsEnabled ? 'Pause 3D' : 'Enable 3D'}
            </button>
          </div>
          <div className="beachfront-stage">
            {graphicsEnabled && supported ? (
              <Mall3DScene
                products={PRODUCTS.filter((product) => product.featuredInMall)}
                selectedProductId={selectedProductId}
                focusRequestTick={focusTick}
                onSelectProduct={showProduct}
                onDiscoverKombucha={() => setKombuchaOpen(true)}
                locale="en"
              />
            ) : <StaticBeachfront />}
          </div>
          <div className="world-caption"><span>Gerstner ocean · mountain cinema · water park · six collector pedestals</span><span>3D is optional. Shopping works without it.</span></div>
        </section>

        <section className="catalog section-shell" id="catalog">
          <div className="section-heading">
            <div><span className="eyebrow"><PackageCheck size={15} /> THE BEACHFRONT CATALOG</span><h2>Objects with a clear status.</h2></div>
            <p>Only the collector edition can be purchased. Preview listings are not for sale yet.</p>
          </div>
          <div className="catalog-grid">
            {PRODUCTS.map((product, index) => (
              <article className={`product-card ${product.availability === 'available' ? 'product-card-available' : ''}`} key={product.id}>
                <button className="product-image-button" type="button" onClick={() => showProduct(product)} aria-label={`View ${product.title}`}>
                  <ProductArtwork product={product} large={index === 0} />
                  <span className={`availability availability-${product.availability}`}>{product.availability === 'available' ? 'AVAILABLE NOW' : 'PREVIEW · NOT FOR SALE'}</span>
                </button>
                <div className="product-card-copy">
                  <span className="product-index">{String(index + 1).padStart(2, '0')} / {String(PRODUCTS.length).padStart(2, '0')}</span>
                  <h3>{product.title}</h3>
                  <p>{product.subtitle}</p>
                  <div className="product-card-bottom">
                    <strong>{product.availability === 'available' ? `$${product.priceUsd} USD` : product.priceUsd > 0 ? 'Price under review' : 'Free exploration'}</strong>
                    <button className="round-action" type="button" onClick={() => showProduct(product)} aria-label={`Open ${product.title} details`}><Plus size={19} /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <WavePoolLab graphicsEnabled={graphicsEnabled && supported} />

        <section className="reading-room section-shell" id="reading-room">
          <div className="reading-copy">
            <span className="eyebrow"><BookOpen size={15} /> THE READING ROOM</span>
            <h2>A book you can keep<br />without a signal.</h2>
            <p>The finished edition contains the original six Fluid Motion chapters and reflection prompts. The PDF and EPUB travel cleanly; the HTML reader adds optional speech and soft tones.</p>
            <a className="button button-secondary" href="./collector-sample.html" target="_blank" rel="noreferrer">Read the free sample <ArrowRight size={16} /></a>
          </div>
          <ol className="chapter-list">
            {['The Vision — A Resonance Chamber', 'The 54-Minute Hour & Micro-Flow', 'The Twin 18-Minute Apex', 'Sovereign Rhythm & Tauranganui', 'The Lotus Nexus', 'Creation Over Compliance'].map((chapter, index) => <li key={chapter}><span>{['I', 'II', 'III', 'IV', 'V', 'VI'][index]}</span>{chapter}</li>)}
          </ol>
        </section>

        <section className="purchase-path section-shell" id="how-it-works">
          <div className="section-heading">
            <div><span className="eyebrow"><Check size={15} /> A DELIBERATE CHECKOUT</span><h2>No fake instant download.</h2></div>
            <p>The shop never marks a payment as successful. The creator checks the real PayPal receipt before sending the files.</p>
          </div>
          <ol className="purchase-steps">
            <li><span>1</span><h3>Pay at PayPal</h3><p>The $9 USD order opens at PayPal. A click alone is not proof of payment.</p></li>
            <li><span>2</span><h3>Send your receipt</h3><p>Use the prepared email to share the transaction ID and your delivery address.</p></li>
            <li><span>3</span><h3>Receive your edition</h3><p>After receipt review, the creator manually sends the PDF, EPUB and offline HTML.</p></li>
          </ol>
          <div className="purchase-action"><button className="button button-primary" type="button" onClick={() => showProduct(collector)}>View the $9 collector edition <ArrowRight size={17} /></button><a className="text-link" href={buildReceiptEmailUrl()}>Already paid? Prepare your receipt email <Mail size={14} /></a></div>
        </section>

        <section className="entrances section-shell" id="entrances">
          <div className="section-heading">
            <div><span className="eyebrow"><Waves size={15} /> ONE ECOSYSTEM · THREE DOORS</span><h2>Each world has a purpose.</h2></div>
            <p>The three sites overlap visually without pretending to be the same place.</p>
          </div>
          <div className="entrance-grid">
            <a className="entrance-card" href="https://fluidmotiontv.tech/" target="_blank" rel="noreferrer"><EntranceArt kind="fern" /><div><span>FLUIDMOTIONTV.TECH</span><h3>Fern Entrance Tunnel</h3><p>Enter the FlowTouch studio and living creative tools.</p><ExternalLink size={18} /></div></a>
            <a className="entrance-card" href="https://dragon9.online/" target="_blank" rel="noreferrer"><EntranceArt kind="aquarium" /><div><span>DRAGON9.ONLINE</span><h3>Aquarium Tunnel</h3><p>Cross into the Dragon Nine archive, hoard and time world.</p><ExternalLink size={18} /></div></a>
          </div>
          <a className="domain-current" href="https://fluidmotiontv.site/" target="_blank" rel="noreferrer"><span>FLUIDMOTIONTV.SITE</span><strong>Beachfront, books and this working shop</strong><ArrowRight /></a>
        </section>
      </main>

      <footer className="site-footer">
        <div><Waves size={32} /><h2>Fluid Motion<br />of the Future.</h2></div>
        <div><span>CREATOR & RECEIPT SUPPORT</span><a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a><p>Manual digital fulfilment. No automatic account. No venue admission.</p></div>
        <nav aria-label="Footer navigation"><a href="#catalog">Catalog</a><a href="#wave-lab">Wave Lab</a><a href="#how-it-works">Delivery</a><a href="#top">Back to top</a></nav>
        <small>© 2026 Fluid Motion TV / Dragon Nine · Our Guests Are Our Treasures · Hospitality Paramount</small>
      </footer>

      {selectedProduct && (
        <Overlay label={selectedProduct.title} onClose={() => setSelectedProduct(null)}>
          <div className="product-detail-art"><ProductArtwork product={selectedProduct} large /></div>
          <div className="product-detail-copy">
            <span className="eyebrow">{selectedProduct.category.toUpperCase()} · {selectedProduct.availability === 'available' ? 'AVAILABLE' : 'PREVIEW ONLY'}</span>
            <h2>{selectedProduct.title}</h2>
            <p className="detail-subtitle">{selectedProduct.subtitle}</p>
            <p>{selectedProduct.description}</p>
            <ul className="includes-list">{selectedProduct.includes.map((item) => <li key={item}><Check size={15} />{item}</li>)}</ul>
            <div className="fulfilment-note"><strong>{selectedProduct.availability === 'available' ? 'How delivery works' : 'Current status'}</strong><p>{selectedProduct.fulfilment}</p></div>
            {selectedProduct.availability === 'available' ? (
              <>
                <div className="detail-price"><strong>$9 USD</strong><span>One personal-use digital edition</span></div>
                <button className="button button-primary button-full" type="button" onClick={addCollector}>{inCart ? 'Open bag to check out' : 'Add to bag'} <ShoppingBag size={17} /></button>
                <a className="text-link" href="./collector-sample.html" target="_blank" rel="noreferrer">Read the free opening chapter <ExternalLink size={14} /></a>
              </>
            ) : selectedProduct.id === 'virtual-waterpark' ? (
              <a className="button button-primary button-full" href="#wave-lab" onClick={() => setSelectedProduct(null)}>Open the Wave Pool Lab <Waves size={17} /></a>
            ) : (
              <a className="button button-secondary button-full" href={buildEnquiryUrl(selectedProduct)}>Ask about this preview <Mail size={17} /></a>
            )}
            {selectedProduct.featuredInMall && supported && graphicsEnabled && <button className="text-button" type="button" onClick={() => focusInMall(selectedProduct)}><Eye size={15} /> Find this object in the 3D mall</button>}
          </div>
        </Overlay>
      )}

      {cartOpen && (
        <Overlay label="Your bag" side onClose={() => setCartOpen(false)}>
          <div className="cart-heading"><span className="eyebrow">YOUR BAG · {inCart ? '01' : '00'}</span><h2>{inCart ? 'One world to keep.' : 'Your bag is quiet.'}</h2></div>
          {inCart ? (
            <>
              <div className="cart-item"><ProductArtwork product={collector} /><div><h3>{collector.title}</h3><p>Offline Collector Edition</p><strong>$9 USD</strong><button className="text-button" type="button" onClick={() => { setInCart(false); setCheckoutOpened(false); }}><Minus size={14} /> Remove</button></div></div>
              <dl className="cart-total"><div><dt>Digital subtotal</dt><dd>$9.00 USD</dd></div><div><dt>Delivery</dt><dd>Manual email</dd></div></dl>
              <a className="button button-primary button-full" href={checkoutUrl} target="_blank" rel="noreferrer" onClick={() => setCheckoutOpened(true)}>Continue to PayPal <ExternalLink size={17} /></a>
              <p className="cart-disclaimer">PayPal handles the payment. This shop does not receive card details and cannot verify a payment from a browser click.</p>
              {checkoutOpened && <div className="receipt-next" role="status"><strong>After completing payment at PayPal</strong><p>Send the real transaction ID and your preferred delivery email. Do not mark this order as paid yourself.</p><a className="button button-secondary button-full" href={buildReceiptEmailUrl()}>Prepare receipt email <Mail size={16} /></a></div>}
            </>
          ) : <button className="button button-secondary" type="button" onClick={() => { setCartOpen(false); showProduct(collector); }}>View the available edition <ArrowRight size={16} /></button>}
        </Overlay>
      )}

      {kombuchaOpen && (
        <Overlay label="Kombucha discovery" onClose={() => setKombuchaOpen(false)}>
          <div className="kombucha-modal"><div className="kombucha-bottle" aria-hidden="true"><span>KOMBUCHA</span><strong>09</strong></div><span className="eyebrow">A SMALL BEACHFRONT SECRET</span><h2>You found the Kombucha.</h2><p>A cold bottle for the road, hidden among the working worlds. This is an easter egg, not a product or a reward.</p><button className="button button-primary" type="button" onClick={() => setKombuchaOpen(false)}>Back to the coast <ArrowRight size={16} /></button></div>
        </Overlay>
      )}

      {notice && <div className="toast" role="status">{notice}<button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={15} /></button></div>}
    </>
  );
}
