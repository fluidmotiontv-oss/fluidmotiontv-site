#!/usr/bin/env node
/**
 * Builds:
 *  1. books/aetheria_ferns_collection.aeth — backward-compatible ZIP AETH-2.0 + AETH-2.1-SELF-PLAYING 3D eBook
 *  2. packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip — clean customer starter bundle (< 25 MiB, zero internal paths)
 *  3. packs/xmas_kit_3_manifest.json — clean verified 8-asset delivery manifest (D9-TIER-01-3USD -> prod-xmas-kit-3)
 *
 * Zero external npm dependencies (uses built-in Node zlib + crypto + pure ZIP writer).
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const REPO_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

// CRC32 table for standard ZIP writing
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[i] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Pure Node.js ZIP builder (supports STORE for already-compressed MP3/ZIP and DEFLATE for JSON/text).
 * @param {Array<{name: string, data: Buffer, compress?: boolean}>} entries
 */
function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const raw = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data, 'utf8');
    const crc = crc32(raw);
    const shouldCompress = entry.compress !== false && raw.length > 64;
    const comp = shouldCompress ? zlib.deflateRawSync(raw, { level: 6 }) : raw;
    const method = shouldCompress ? 8 : 0;

    // DOS timestamp (2026-12-25 14:00:00)
    const dosTime = (14 << 11) | (0 << 5) | 0;
    const dosDate = ((2026 - 1980) << 9) | (12 << 5) | 25;

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0x0800, 6); // UTF-8 filename flag
    lfh.writeUInt16LE(method, 8);
    lfh.writeUInt16LE(dosTime, 10);
    lfh.writeUInt16LE(dosDate, 12);
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(comp.length, 18);
    lfh.writeUInt32LE(raw.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);

    localParts.push(lfh, nameBuf, comp);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0x0800, 8);
    cdh.writeUInt16LE(method, 10);
    cdh.writeUInt16LE(dosTime, 12);
    cdh.writeUInt16LE(dosDate, 14);
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(comp.length, 20);
    cdh.writeUInt32LE(raw.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt16LE(0, 30);
    cdh.writeUInt16LE(0, 32);
    cdh.writeUInt16LE(0, 34);
    cdh.writeUInt16LE(0, 36);
    cdh.writeUInt32LE(0, 38);
    cdh.writeUInt32LE(offset, 42);

    centralParts.push(cdh, nameBuf);
    offset += lfh.length + nameBuf.length + comp.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function sha256File(relPath) {
  const full = path.join(REPO_ROOT, relPath);
  const buf = fs.readFileSync(full);
  return {
    path: relPath,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
}

// ── 1. Build Self-Playing 3D .aeth Collection Bundle ──────────────────────────
const CHAPTERS = [
  {
    id: 'ch1-ferns-gate',
    chapter_num: 1,
    heading: 'Chapter I // The Ferns & Flows Threshold',
    subtitle: 'Tauranganui Coastal Sanctuary & Holographic Pedestal',
    duration_sec: 11,
    audio_track: './audio/raw-power.mp3',
    audio_label: 'Raw Power (432 Hz Local Stem)',
    scene: { preset: 'ferns', accent_hex: '#10b981', glow_hex: '#06b6d4', sky_hex: '#030712' },
    body: 'Step beneath the emerald canopy of Tauranganui on the West Coast of New Zealand. Before you rises the Ferns & Flows holographic pedestal—a self-contained spatial volume built to run smoothly offline, on mobile glass, and across low-VRAM desktop workstations without external trackers or CDNs.',
    pages: [
      {
        id: 'p1',
        title: 'Arrival at the Coastal Sanctuary',
        duration_sec: 10,
        text: 'Step beneath the emerald canopy of Tauranganui on the West Coast of New Zealand. Mist rolls off the Tasman swell as silver fern fronds frame a glowing obsidian pedestal at the center of the Ferns & Flows foyer.',
        narration: 'Chapter One. The Ferns and Flows Threshold. Step beneath the emerald canopy of Tauranganui on the West Coast of New Zealand.'
      },
      {
        id: 'p2',
        title: 'Zero-Dependency Spatial Books',
        duration_sec: 11,
        text: 'An Aetheria .aeth collection pack is designed to live natively in your browser and offline archive. Every chapter carries its own 3D lighting mood, timed pacing, Pick-a-Path branches, and direct local audio cues.',
        narration: 'An Aetheria dot-aeth collection pack lives natively in your browser and offline archive, pairing 3D lighting moods with timed pacing and local audio cues.'
      },
      {
        id: 'p3',
        title: 'Guided or Free Exploration',
        duration_sec: 10,
        text: 'Press Play to let the book turn its own pages at your chosen cadence, pause anytime to orbit the holographic pedestal, or switch to crisp 2D reading mode whenever you want pure typography.',
        narration: 'Press Play to let the book turn its own pages at your chosen cadence, or pause anytime to inspect the holographic pedestal.'
      }
    ],
    holo_media: null,
    choices: [
      { label: 'Next: Chapter II — Distinguished Thoughts', target: 'ch2-distinguished-thoughts' },
      { label: 'Jump to Chapter IV — Dragon 9 Chronos', target: 'ch4-dragon9-clock' }
    ]
  },
  {
    id: 'ch2-distinguished-thoughts',
    chapter_num: 2,
    heading: 'Chapter II // Distinguished Thoughts',
    subtitle: 'Signal, Attention & Sovereign Creative Architecture',
    duration_sec: 11,
    audio_track: './audio/raw-power.mp3',
    audio_label: 'Raw Power (432 Hz Local Stem)',
    scene: { preset: 'prism', accent_hex: '#00f0ff', glow_hex: '#38bdf8', sky_hex: '#040b18' },
    body: 'Distinguished Thoughts examines how clear creative signal survives noisy networks. By keeping tools lean, pricing transparent in harmonic tiers, and media directly downloadable, independent studios preserve authorship without renting attention from algorithmic feeds.',
    pages: [
      {
        id: 'p1',
        title: 'The Architecture of Clear Signal',
        duration_sec: 11,
        text: 'Every platform eventually asks creators to trade ownership for convenience. Distinguished Thoughts begins with the opposite premise: build resilient, portable artifacts that remain readable even when the wider cloud goes quiet.',
        narration: 'Chapter Two. Distinguished Thoughts. Build resilient, portable artifacts that remain readable even when the wider cloud goes quiet.'
      },
      {
        id: 'p2',
        title: 'Collection-Style Editions',
        duration_sec: 11,
        text: 'Rather than scattering ideas across ephemeral posts, Aetheria gathers writing, spatial scenes, and 432 Hz sound into cohesive collection packs—each verifiable by SHA-256 checksum and honest delivery links.',
        narration: 'Aetheria gathers writing, spatial scenes, and 432 hertz sound into cohesive collection packs, each verifiable by checksum.'
      },
      {
        id: 'p3',
        title: 'From Reader to Co-Author',
        duration_sec: 10,
        text: 'Every book pedestal doubles as a studio blueprint. Readers can step through the sequence linearly, branch across themes, or inspect the open .aeth format specification to craft new spatial chapters.',
        narration: 'Every book pedestal doubles as a studio blueprint for new spatial chapters.'
      }
    ],
    holo_media: null,
    choices: [
      { label: 'Next: Chapter III — Angles & Daemons', target: 'ch3-angles-and-daemons' },
      { label: 'Back: Chapter I — Ferns & Flows Threshold', target: 'ch1-ferns-gate' }
    ]
  },
  {
    id: 'ch3-angles-and-daemons',
    chapter_num: 3,
    heading: 'Chapter III // Angles & Daemons',
    subtitle: 'Rotational Geometry & Persistent Craft Loops',
    duration_sec: 11,
    audio_track: './audio/peace-to-the-world.mp3',
    audio_label: 'Peace to the World (Local Stem)',
    scene: { preset: 'icosa', accent_hex: '#a855f7', glow_hex: '#38bdf8', sky_hex: '#090617' },
    body: 'Angles define how a viewer perceives depth in three dimensions; daemons represent the quiet, disciplined processes that keep a creative studio humming. Together they turn raw drafts into repeatable spatial experiences.',
    pages: [
      {
        id: 'p1',
        title: 'Angular Vectors in 3D Space',
        duration_sec: 11,
        text: 'Rotate a single plane by nine degrees and the entire horizon shifts. In the holographic reading room, subtle angular offsets separate foreground typography from the living fern canopy behind it without overwhelming low-memory GPUs.',
        narration: 'Chapter Three. Angles and Daemons. Rotate a single plane by nine degrees and the entire horizon shifts.'
      },
      {
        id: 'p2',
        title: 'The Quiet Craft Daemons',
        duration_sec: 11,
        text: 'Behind every clean public page run small, verifiable routines: checksum audits, offline caches, and zero-tracking static builds. Good daemons stay invisible, deterministic, and easy to roll back when needed.',
        narration: 'Behind every clean public page run small, verifiable routines that stay invisible, deterministic, and easy to roll back.'
      },
      {
        id: 'p3',
        title: 'Reduced Motion & Comfort',
        duration_sec: 10,
        text: 'Spatial storytelling must stay welcoming to every reader. When Reduced Motion is enabled, orbital drift yields gracefully to crisp, calm page framing while keeping full chapter cadence intact.',
        narration: 'When reduced motion is enabled, orbital drift yields gracefully to calm page framing.'
      }
    ],
    holo_media: null,
    choices: [
      { label: 'Next: Chapter IV — Dragon 9 Chronos', target: 'ch4-dragon9-clock' },
      { label: 'Back: Chapter II — Distinguished Thoughts', target: 'ch2-distinguished-thoughts' }
    ]
  },
  {
    id: 'ch4-dragon9-clock',
    chapter_num: 4,
    heading: 'Chapter IV // The 26×54m Dragon 9 Chronos',
    subtitle: '1,440 Solar Minutes · 00:09 Start · Twin 18-Minute Apex Gates',
    duration_sec: 12,
    audio_track: './audio/peace-to-the-world.mp3',
    audio_label: 'Peace to the World (Local Stem)',
    scene: { preset: 'chronos', accent_hex: '#38bdf8', glow_hex: '#fbbf24', sky_hex: '#040a18' },
    body: 'The Dragon 9 solar clock divides the 1,440-minute day into 26 operational hours of 54 minutes starting at 00:09, anchored by two 18-minute Apex calibration periods at 11:51–12:09 and 23:51–00:09.',
    pages: [
      {
        id: 'p1',
        title: '00:09 Solar Day Anchor',
        duration_sec: 12,
        text: '26 operational hours × 54 minutes = 1,404 minutes. Add twin 18-minute Apex periods (36 minutes) and the complete 1,440-minute solar cycle closes with exact harmonic symmetry—beginning each operational day at 00:09.',
        narration: 'Chapter Four. The Dragon 9 Chronos. Twenty-six operational hours of fifty-four minutes plus twin eighteen-minute Apex periods equal one thousand four hundred and forty solar minutes.'
      },
      {
        id: 'p2',
        title: 'Twin 18-Minute Apex Calibration Windows',
        duration_sec: 11,
        text: 'Between 11:51 and 12:09 (Midday Apex) and 23:51 to 00:09 (Midnight Apex), the dial enters a gold calibration gate—a built-in pause to breathe, review logs, and synchronize studio craft with the coastal horizon.',
        narration: 'Midday Apex runs from eleven fifty-one to twelve oh-nine, and Midnight Apex runs from twenty-three fifty-one to zero zero oh-nine.'
      },
      {
        id: 'p3',
        title: 'Nonary Cadence in Everyday Creation',
        duration_sec: 11,
        text: 'Working in focused 54-minute operational blocks keeps complex builds bounded: inspect, build, test, verify, and leave a clear handoff before the next gate turns.',
        narration: 'Working in focused fifty-four minute blocks keeps complex builds bounded and verifiable.'
      }
    ],
    holo_media: null,
    choices: [
      { label: 'Next: Chapter V — Future Fluid Media', target: 'ch5-future-fluid-media' },
      { label: 'Back: Chapter III — Angles & Daemons', target: 'ch3-angles-and-daemons' }
    ]
  },
  {
    id: 'ch5-future-fluid-media',
    chapter_num: 5,
    heading: 'Chapter V // Future Fluid Media & 432/528 Hz',
    subtitle: 'Three-Domain Relay & Local Audio Stems',
    duration_sec: 11,
    audio_track: './audio/dawn1music.mp3',
    audio_label: 'Dawn 1 Music (Local Stem)',
    scene: { preset: 'wave', accent_hex: '#22d3ee', glow_hex: '#10b981', sky_hex: '#030d16' },
    body: 'Fluid Motion TV links three complementary domains—fluidmotiontv.site for the 3D storefront and foyer, fluidmotiontv.tech for studio tools and .aeth packs, and dragon9.online for the live celestial clock—backed by direct local MP3 stems tuned around 432 Hz and 528 Hz principles.',
    pages: [
      {
        id: 'p1',
        title: 'The Three-Domain Relay',
        duration_sec: 11,
        text: 'Each domain plays a focused role: fluidmotiontv.site welcomes visitors through the Ferns & Flows beachfront foyer, fluidmotiontv.tech hosts studio utilities, and dragon9.online anchors the live 26×54m solar broadcast clock.',
        narration: 'Chapter Five. Future Fluid Media. Three domains work in relay: dot site for the foyer and storefront, dot tech for studio tools, and dragon9 dot online for the live clock.'
      },
      {
        id: 'p2',
        title: 'Pythagorean 432 Hz & 528 Hz Stems',
        duration_sec: 11,
        text: 'Music in the foyer and reader plays strictly after your tap or click—direct local MP3 stems (raw-power.mp3, peace-to-the-world.mp3, dawn1music.mp3) with zero autoplay surprises, zero continuous synthetic drones, and zero third-party streaming embeds.',
        narration: 'Music plays strictly after your tap or click using direct local MP3 stems, with zero synthetic drones and zero third-party streaming embeds.'
      },
      {
        id: 'p3',
        title: 'Offline-Ready PWA Architecture',
        duration_sec: 10,
        text: 'Because all scripts, shaders, audio tracks, and .aeth chapters resolve via clean relative paths, you can cache this reader for offline reading on desktop or mobile and resume right where you left off.',
        narration: 'Every script, audio track, and chapter resolves cleanly for offline reading and automatic position resume.'
      }
    ],
    holo_media: null,
    choices: [
      { label: 'Next: Chapter VI — The Augmentum & Deniro 9', target: 'ch6-the-augmentum' },
      { label: 'Back: Chapter IV — Dragon 9 Chronos', target: 'ch4-dragon9-clock' }
    ]
  },
  {
    id: 'ch6-the-augmentum',
    chapter_num: 6,
    heading: 'Chapter VI // The Augmentum & Deniro 9',
    subtitle: 'Modular Expansion, 5/3/1 Split & Hidden Kombucha Chamber',
    duration_sec: 12,
    audio_track: './audio/dawn1music.mp3',
    audio_label: 'Dawn 1 Music (Local Stem)',
    scene: { preset: 'augmentum', accent_hex: '#fbbf24', glow_hex: '#10b981', sky_hex: '#080914' },
    body: 'The Augmentum closes the first collection cycle with modular expansion: harmonic patronage tiers ($3 to $5,400 USD), the Deniro 9 (5/3/1) community covenant, and the hidden FlowTouch Kombucha resonance orb waiting for curious explorers.',
    pages: [
      {
        id: 'p1',
        title: 'Harmonic Patronage & Deniro 9 (5 / 3 / 1)',
        duration_sec: 12,
        text: 'Harmonic USD tiers ($3, $9, $18, $27, $54 Flagship, $108, $270, $540, $810, $1,800, $2,700, $5,400) follow multiples of 3 and 9, paired with the Deniro 9 5/3/1 covenant supporting buyers, the creative community fund, and the studio reserve.',
        narration: 'Chapter Six. The Augmentum. Harmonic patronage tiers follow multiples of three and nine, paired with the Deniro 9 five, three, one community covenant.'
      },
      {
        id: 'p2',
        title: 'The Hidden FlowTouch Kombucha Resonance',
        duration_sec: 11,
        text: 'Like the coastal foyer itself, this 3D reading room hides a golden Kombucha relic orb—press the K key or tap the shimmering amber orb behind the pedestal to trigger a brief 528 Hz celebratory chime.',
        narration: 'Press the K key or tap the amber orb behind the pedestal to unlock the hidden FlowTouch Kombucha shimmer.'
      },
      {
        id: 'p3',
        title: 'End of Collection Cycle — Continue Exploring',
        duration_sec: 11,
        text: 'You have reached the closing chamber of the Aetheria Ferns & Flows Collection. Replay from Chapter I, load any other .aeth bundle from your device, or step back into the 3D Foyer and Creator Xmas Kit delivery hub.',
        narration: 'You have reached the closing chamber of the Aetheria Ferns and Flows Collection. Replay anytime or step back into the 3D Foyer.'
      }
    ],
    holo_media: null,
    choices: [
      { label: 'Replay from Chapter I — Ferns & Flows Threshold', target: 'ch1-ferns-gate' },
      { label: 'Revisit Chapter IV — Dragon 9 Chronos', target: 'ch4-dragon9-clock' }
    ]
  }
];

const aethManifest = {
  format: 'AETH-2.0',
  extension: 'AETH-2.1-SELF-PLAYING',
  mode: 'self-playing-pick-a-path',
  book_id: 'aetheria-ferns-collection-v1',
  engine: 'FluidMotionTV-Dragon9-FlowTouch',
  title: 'Aetheria: Ferns & Flows Collection',
  subtitle: 'Self-Playing 3D .AETH Omnibus (6 Chapters · 18 Timed Scenes)',
  author: 'Dr. Agonine / Fluid Motion TV',
  location: 'West Coast, New Zealand (Tauranganui)',
  sku: 'prod-xmas-kit-3',
  storefront_sku: 'D9-TIER-01-3USD',
  price_usd: 3,
  paypal_receiver: 'fluidmotion.tv@gmail.com',
  entry_node: CHAPTERS[0].id,
  chapter_order: CHAPTERS.map(c => c.id),
  node_count: CHAPTERS.length,
  pedestal: {
    accent_hex: '#10b981',
    spine_depth: 0.28
  },
  playback: {
    default_speed: 1,
    default_page_sec: 11,
    speeds: [0.5, 0.75, 1, 1.5, 2],
    audio_requires_gesture: true,
    kombucha_easter_egg: true
  }
};

const aethEntries = [
  { name: 'manifest.json', data: Buffer.from(JSON.stringify(aethManifest, null, 2) + '\n', 'utf8'), compress: true },
  ...CHAPTERS.map(ch => ({
    name: `nodes/${ch.id}.json`,
    data: Buffer.from(JSON.stringify(ch, null, 2) + '\n', 'utf8'),
    compress: true
  }))
];

const aethZipBuf = buildZip(aethEntries);
const aethOutPath = path.join(REPO_ROOT, 'books', 'aetheria_ferns_collection.aeth');
fs.writeFileSync(aethOutPath, aethZipBuf);
const aethSha = crypto.createHash('sha256').update(aethZipBuf).digest('hex');

// ── 2. Verify all 8 required customer assets ──────────────────────────────────
const EIGHT_ASSETS = [
  { id: 'audio-raw-power', kind: 'audio', title: 'Raw Power (432 Hz Audio Stem)', path: 'audio/raw-power.mp3' },
  { id: 'audio-dawn1music', kind: 'audio', title: 'Dawn 1 Music (Full Audio Stem)', path: 'audio/dawn1music.mp3' },
  { id: 'audio-peace', kind: 'audio', title: 'Peace to the World (Audio Stem)', path: 'audio/peace-to-the-world.mp3' },
  { id: 'book-01', kind: 'book', title: '01 — Distinguished Thoughts (Archive Markdown)', path: 'books/01_distinguished_thoughts.md' },
  { id: 'book-02', kind: 'book', title: '02 — Angles and Daemons (Archive Markdown)', path: 'books/02_angles_and_daemons.md' },
  { id: 'book-03', kind: 'book', title: '03 — Dragon 9 Clock Handbook (Archive Markdown)', path: 'books/03_dragon9_clock_handbook.md' },
  { id: 'book-04', kind: 'book', title: '04 — Future Fluid Media (Archive Markdown)', path: 'books/04_future_fluid_media.md' },
  { id: 'book-05', kind: 'book', title: '05 — The Augmentum (Archive Markdown)', path: 'books/05_the_augmentum.md' }
].map(item => {
  const info = sha256File(item.path);
  return { ...item, bytes: info.bytes, sha256: info.sha256 };
});

// ── 3. Build Clean Customer Starter ZIP (< 25 MiB, ZERO internal paths) ───────
// Note: raw-power.mp3 (3.9 MB) + peace-to-the-world.mp3 (6.5 MB) + .aeth + clean reader guides = ~10.6 MB (< 25 MiB Cloudflare Pages limit).
// dawn1music.mp3 (20.4 MB) is linked directly on delivery-xmas-kit-3.html so every individual file stays safely under 25 MiB.
const cleanBookGuides = CHAPTERS.slice(1).map((ch, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  const text = [
    `${ch.heading}`,
    `${ch.subtitle}`,
    `Fluid Motion TV // West Coast, New Zealand (Tauranganui)`,
    `================================================================`,
    '',
    ch.body,
    '',
    ...ch.pages.flatMap((p, pi) => [
      `--- Scene ${pi + 1}: ${p.title} ---`,
      p.text,
      ''
    ])
  ].join('\n');
  return { name: `guides/${num}_${ch.id.replace(/^ch\d+-/, '')}.txt`, data: Buffer.from(text, 'utf8'), compress: true };
});

const cleanZipManifest = {
  schema_version: '1.0.0',
  product_sku: 'prod-xmas-kit-3',
  storefront_sku: 'D9-TIER-01-3USD',
  title: 'Fluid Motion TV — Creator Xmas Kit ($3 USD)',
  region: 'West Coast, New Zealand (Tauranganui)',
  support_email: 'fluidmotion.tv@gmail.com',
  delivery_page: 'https://foyer.fluidmotiontv.site/delivery-xmas-kit-3.html',
  self_playing_reader: 'https://foyer.fluidmotiontv.site/aeth_player.html',
  included_in_this_zip: [
    'README_CREATOR_XMAS_KIT.txt',
    'manifest.json',
    'audio/raw-power.mp3',
    'audio/peace-to-the-world.mp3',
    'books/aetheria_ferns_collection.aeth',
    ...cleanBookGuides.map(g => g.name)
  ],
  direct_download_note: 'audio/dawn1music.mp3 (20.4 MiB) and the 5 full archive markdown files are provided as direct one-click downloads on the delivery page so every package stays under Cloudflare Pages 25 MiB per-file edge limits.',
  verified_assets: EIGHT_ASSETS.map(a => ({
    id: a.id,
    title: a.title,
    relative_path: a.path,
    bytes: a.bytes,
    sha256: a.sha256
  }))
};

const cleanReadme = [
  'FLUID MOTION TV — CREATOR XMAS KIT ($3 USD)',
  'Storefront SKU: D9-TIER-01-3USD  |  Fulfillment SKU: prod-xmas-kit-3',
  'West Coast, New Zealand (Tauranganui)  |  Support: fluidmotion.tv@gmail.com',
  '========================================================================',
  '',
  'Thank you for supporting Fluid Motion TV.',
  '',
  'INCLUDED IN THIS CLEAN STARTER PACKAGE:',
  '  1. audio/raw-power.mp3',
  '  2. audio/peace-to-the-world.mp3',
  '  3. books/aetheria_ferns_collection.aeth  (Open in aeth_player.html or aeth_reader_v2.html)',
  '  4. guides/01..05 clean offline text editions',
  '  5. manifest.json (SHA-256 verification list for all 8 Creator Xmas Kit assets)',
  '',
  'ADDITIONAL DIRECT DOWNLOAD ON THE DELIVERY PAGE:',
  '  - audio/dawn1music.mp3 (20.4 MiB — linked directly so this ZIP stays under 25 MiB)',
  '  - All 5 archive markdown files (books/01..05_*.md)',
  '',
  'ONLINE DELIVERY HUB & 3D READER:',
  '  - Delivery Hub: https://foyer.fluidmotiontv.site/delivery-xmas-kit-3.html',
  '  - 3D .AETH Player: https://foyer.fluidmotiontv.site/aeth_player.html',
  '  - Ferns & Flows 3D Foyer: https://foyer.fluidmotiontv.site/',
  '',
  'MANUAL DELIVERY SUPPORT:',
  '  If you need assistance or manual re-delivery of any file, email fluidmotion.tv@gmail.com',
  '  with your PayPal Transaction ID and SKU D9-TIER-01-3USD.',
  ''
].join('\n');

const rawPowerBuf = fs.readFileSync(path.join(REPO_ROOT, 'audio/raw-power.mp3'));
const peaceBuf = fs.readFileSync(path.join(REPO_ROOT, 'audio/peace-to-the-world.mp3'));

const cleanZipEntries = [
  { name: 'README_CREATOR_XMAS_KIT.txt', data: Buffer.from(cleanReadme, 'utf8'), compress: true },
  { name: 'manifest.json', data: Buffer.from(JSON.stringify(cleanZipManifest, null, 2) + '\n', 'utf8'), compress: true },
  { name: 'audio/raw-power.mp3', data: rawPowerBuf, compress: false },
  { name: 'audio/peace-to-the-world.mp3', data: peaceBuf, compress: false },
  { name: 'books/aetheria_ferns_collection.aeth', data: aethZipBuf, compress: false },
  ...cleanBookGuides
];

const packsDir = path.join(REPO_ROOT, 'packs');
fs.mkdirSync(packsDir, { recursive: true });
const cleanZipPath = path.join(packsDir, 'FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip');
const cleanZipBuf = buildZip(cleanZipEntries);
fs.writeFileSync(cleanZipPath, cleanZipBuf);
const cleanZipSha = crypto.createHash('sha256').update(cleanZipBuf).digest('hex');

// Safety check: strictly under 25 MiB and zero internal paths in text entries
const MAX_CF_BYTES = 25 * 1024 * 1024;
if (cleanZipBuf.length >= MAX_CF_BYTES) {
  throw new Error(`Clean ZIP exceeds 25 MiB limit: ${cleanZipBuf.length}`);
}
for (const e of [...aethEntries, cleanZipEntries[0], cleanZipEntries[1], ...cleanBookGuides]) {
  const s = e.data.toString('utf8');
  if (/\/data\/data\/com\.termux|\/home\/tim/i.test(s)) {
    throw new Error(`Forbidden internal path detected in ${e.name}`);
  }
}

const publicManifest = {
  schema_version: '1.0.0',
  storefront_sku: 'D9-TIER-01-3USD',
  fulfillment_sku: 'prod-xmas-kit-3',
  title: 'Creator Xmas Kit ($3 USD)',
  price_usd: 3,
  currency: 'USD',
  support_email: 'fluidmotion.tv@gmail.com',
  automated_verification_status: 'PENDING_SERVER_SIDE_SETUP',
  manual_delivery_active: true,
  clean_starter_pack: {
    path: 'packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip',
    bytes: cleanZipBuf.length,
    sha256: cleanZipSha
  },
  aeth_collection_pack: {
    path: 'books/aetheria_ferns_collection.aeth',
    bytes: aethZipBuf.length,
    sha256: aethSha,
    chapters: CHAPTERS.length,
    scenes: CHAPTERS.reduce((sum, c) => sum + c.pages.length, 0)
  },
  verified_assets: EIGHT_ASSETS
};

fs.writeFileSync(
  path.join(packsDir, 'xmas_kit_3_manifest.json'),
  JSON.stringify(publicManifest, null, 2) + '\n',
  'utf8'
);

console.log(JSON.stringify({
  ok: true,
  aeth_bundle: { path: 'books/aetheria_ferns_collection.aeth', bytes: aethZipBuf.length, sha256: aethSha },
  clean_zip: { path: 'packs/FluidMotionTV_Creator_Xmas_Kit_3_Clean.zip', bytes: cleanZipBuf.length, mib: +(cleanZipBuf.length / 1048576).toFixed(2), sha256: cleanZipSha },
  verified_assets_count: EIGHT_ASSETS.length
}, null, 2));
