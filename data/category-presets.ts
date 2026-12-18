/**
 * Suggested categories & subcategories for a lifestyle store, plus a few
 * sample products for the newer categories. Applied from Admin → Categories →
 * "Add suggested categories"; it only ever adds — nothing is removed or renamed.
 */

import { TINTS, normalizeContent, type Category, type Inventory, type Product, type StoreContent } from "./products";

interface SubPreset {
  id: string;
  label: string;
  /** Product names that belong here (used to sort existing products) */
  match?: RegExp;
}
export interface CategoryPreset {
  id: string;
  label: string;
  tint: string;
  /** Tile image used when the sample products are added */
  image?: string;
  subs: SubPreset[];
}

export const SUGGESTED_CATEGORIES: CategoryPreset[] = [
  {
    id: "skincare",
    label: "Skincare",
    tint: "bg-aura-peach",
    subs: [
      { id: "skincare-kits", label: "Kits & Combos", match: /\b(kit|combo|ritual|regime)\b/ },
      { id: "face-serums", label: "Face Serums", match: /serum|essence|ampoule/ },
      { id: "moisturisers", label: "Moisturisers", match: /moisturi[sz]er|face cream|gel cream|night cream/ },
      { id: "cleansers-toners", label: "Cleansers & Toners", match: /toner|cleanser|face ?wash|micellar/ },
      { id: "sunscreen", label: "Sunscreen", match: /sunscreen|spf|sun ?block/ },
      { id: "face-mists", label: "Face Mists", match: /face mist|facial mist/ },
      { id: "lip-care", label: "Lip Care", match: /\blip/ },
    ],
  },
  {
    id: "home-decor",
    label: "Home Decor",
    tint: "bg-aura-sage",
    subs: [
      { id: "lamps-lighting", label: "Lamps & Lighting", match: /lamp|light|pendant|lantern/ },
      { id: "cushions-covers", label: "Cushions & Covers", match: /cushion/ },
      { id: "planters", label: "Planters", match: /planter|plant pot/ },
      { id: "table-decor", label: "Table Decor", match: /tray|coaster|showpiece|figurine|bookend/ },
      { id: "clocks", label: "Clocks", match: /clock/ },
    ],
  },
  {
    id: "bags",
    label: "Tote & Handbags",
    tint: "bg-aura-sand",
    subs: [
      { id: "tote-bags", label: "Tote Bags", match: /tote|shopper/ },
      { id: "crossbody-slings", label: "Crossbody & Slings", match: /crossbody|cross-body|sling/ },
      { id: "handbags", label: "Handbags", match: /handbag|satchel|hobo/ },
      { id: "backpacks", label: "Backpacks", match: /backpack/ },
      { id: "wallets-pouches", label: "Wallets & Pouches", match: /wallet|card holder|clutch/ },
    ],
  },
  {
    id: "apparel",
    label: "Dresses & Apparel",
    tint: "bg-aura-blush",
    subs: [
      { id: "dresses", label: "Dresses", match: /dress/ },
      { id: "kurtas-kurtis", label: "Kurtas & Kurtis", match: /kurta|kurti/ },
      { id: "tops-tees", label: "Tops & Tees", match: /\btop\b|\btee\b|t-shirt|shirt|blouse/ },
      { id: "co-ord-sets", label: "Co-ord Sets", match: /co-?ord/ },
      { id: "loungewear", label: "Loungewear", match: /lounge|pyjama|pajama|nightwear/ },
    ],
  },
  {
    id: "mats",
    label: "Floor Mats & Rugs",
    tint: "bg-aura-cream",
    subs: [
      { id: "doormats", label: "Doormats", match: /door ?mat/ },
      { id: "bath-mats", label: "Bath Mats", match: /bath mat/ },
      { id: "yoga-mats", label: "Yoga Mats", match: /yoga/ },
      { id: "rugs-runners", label: "Rugs & Runners", match: /rug|carpet|runner|dhurrie/ },
      { id: "floor-mats", label: "Floor Mats", match: /\bmat\b/ },
    ],
  },
  {
    id: "essentials",
    label: "Daily Essentials",
    tint: "bg-aura-mint",
    subs: [
      { id: "bottles-tumblers", label: "Bottles & Tumblers", match: /bottle|tumbler|flask/ },
      { id: "food-storage", label: "Food Storage", match: /container|storage|canister/ },
      { id: "lunch-boxes", label: "Lunch Boxes", match: /lunch|tiffin/ },
      { id: "cleaning", label: "Cleaning", match: /clean|scrub pad|duster/ },
    ],
  },
  {
    id: "candles",
    label: "Scented Candles",
    tint: "bg-aura-apricot",
    subs: [
      { id: "candle-gift-sets", label: "Candle Gift Sets", match: /gift|\bset\b/ },
      { id: "diffusers", label: "Reed Diffusers", match: /diffuser|reed/ },
      { id: "tealights", label: "Tealights", match: /tealight|tea light/ },
      { id: "jar-candles", label: "Jar Candles", match: /candle/ },
    ],
  },
  {
    id: "travel",
    label: "Travel Organizers",
    tint: "bg-aura-olive",
    subs: [
      { id: "packing-cubes", label: "Packing Cubes", match: /cube|packing/ },
      { id: "toiletry-kits", label: "Toiletry Kits", match: /toiletry|wash bag|dopp/ },
      { id: "passport-holders", label: "Passport Holders", match: /passport/ },
      { id: "travel-pouches", label: "Travel Pouches", match: /pouch|organi[sz]er/ },
    ],
  },
  {
    id: "bath-body",
    label: "Bath & Body",
    tint: "bg-aura-lavender",
    subs: [
      { id: "body-butters-lotions", label: "Body Butters & Lotions", match: /butter|lotion|body cream/ },
      { id: "soaps", label: "Handmade Soaps", match: /soap/ },
      { id: "body-wash", label: "Body Wash", match: /body wash|shower gel/ },
      { id: "scrubs-salts", label: "Scrubs & Bath Salts", match: /scrub|salt/ },
      { id: "towels", label: "Towels", match: /towel/ },
    ],
  },
  {
    id: "wall-art",
    label: "Wall Art & Vases",
    tint: "bg-aura-champagne",
    subs: [
      { id: "vases", label: "Vases", match: /vase/ },
      { id: "framed-prints", label: "Framed Prints", match: /print|poster|frame/ },
      { id: "mirrors", label: "Mirrors", match: /mirror/ },
      { id: "wall-hangings", label: "Wall Hangings", match: /hanging|macrame|tapestry/ },
    ],
  },
  {
    id: "kitchen-dining",
    label: "Kitchen & Dining",
    tint: "bg-aura-apricot",
    image: "/images/products/p25.svg",
    subs: [
      { id: "mugs-cups", label: "Mugs & Cups", match: /\bmugs?\b|\bcups?\b/ },
      { id: "serveware", label: "Serveware", match: /bowl|platter|serving|server/ },
      { id: "dinnerware", label: "Dinnerware", match: /plate|dinner/ },
      { id: "table-linen", label: "Table Linen", match: /napkin|placemat|table ?cloth|table runner/ },
    ],
  },
  {
    id: "bedding",
    label: "Bedding & Linen",
    tint: "bg-aura-sage",
    image: "/images/products/p27.svg",
    subs: [
      { id: "bedsheets", label: "Bedsheets", match: /bedsheet|bed sheet|fitted sheet/ },
      { id: "throws-blankets", label: "Throws & Blankets", match: /throw|blanket|quilt|dohar/ },
      { id: "pillow-covers", label: "Pillow Covers", match: /pillow cover|pillowcase/ },
      { id: "comforters", label: "Comforters", match: /comforter|duvet/ },
    ],
  },
  {
    id: "jewellery-accessories",
    label: "Jewellery & Accessories",
    tint: "bg-aura-blush",
    image: "/images/products/p29.svg",
    subs: [
      { id: "earrings", label: "Earrings", match: /earring|jhumka|studs?\b/ },
      { id: "necklaces", label: "Necklaces", match: /necklace|chain|pendant necklace/ },
      { id: "scarves-stoles", label: "Scarves & Stoles", match: /scarf|stole|dupatta/ },
      { id: "hair-accessories", label: "Hair Accessories", match: /hair|scrunchie|clip/ },
    ],
  },
  {
    id: "gifts",
    label: "Gifts & Hampers",
    tint: "bg-aura-sage",
    image: "/images/products/p31.svg",
    subs: [
      { id: "gift-hampers", label: "Gift Hampers", match: /hamper|basket/ },
      { id: "gift-sets", label: "Gift Boxes & Sets", match: /gift (box|set)/ },
    ],
  },
];

const sample = (p: Partial<Product> & Pick<Product, "id" | "title" | "category" | "price" | "mrp">): Product => ({
  rating: 4.5,
  reviews: 40,
  image: `/images/products/${p.id}.svg`,
  gallery: [],
  highlights: [],
  options: [],
  variants: [],
  status: "live",
  ...p,
});

/** Sample products for the newer categories (ids that already exist are skipped) */
export const SAMPLE_PRODUCTS: { product: Product; stock: number }[] = [
  {
    stock: 30,
    product: sample({
      id: "p25",
      title: "Stoneware Coffee Mug Set of 2, Ivory & Sage",
      category: "mugs-cups",
      price: 699,
      mrp: 999,
      rating: 4.6,
      reviews: 86,
      description: "Hand-glazed stoneware mugs for slow mornings.",
      details: "A pair of 350ml stoneware mugs with a reactive glaze — no two are exactly alike. Microwave and dishwasher safe.",
      highlights: ["350ml each", "Microwave & dishwasher safe", "Lead-free glaze"],
    }),
  },
  {
    stock: 18,
    product: sample({
      id: "p26",
      title: "Mango Wood Serving Bowl, Large",
      category: "serveware",
      price: 849,
      mrp: 1199,
      rating: 4.4,
      reviews: 52,
      description: "A warm, hand-turned bowl for salads and fruit.",
      details: "Turned from sustainably sourced mango wood and finished with food-safe oil. 28cm across.",
      highlights: ["28cm diameter", "Food-safe finish", "Hand wash only"],
    }),
  },
  {
    stock: 0,
    product: sample({
      id: "p27",
      title: "Percale Cotton Bedsheet Set, 300 TC",
      category: "bedsheets",
      price: 1199,
      mrp: 1999,
      rating: 4.5,
      reviews: 131,
      description: "Crisp, cool percale that softens with every wash.",
      details: "100% cotton percale weave with one flat sheet and pillow covers. Breathable and ideal for Indian summers.",
      highlights: ["100% cotton, 300 thread count", "Includes pillow covers", "Fade-resistant dyes"],
      options: [{ name: "Size", values: [{ label: "Single" }, { label: "Double" }, { label: "King" }] }],
      variants: [
        { id: "p27--single", values: ["Single"], price: 1199, mrp: 1999 },
        { id: "p27--double", values: ["Double"], price: 1599, mrp: 2499 },
        { id: "p27--king", values: ["King"], price: 1899, mrp: 2999 },
      ],
    }),
  },
  {
    stock: 14,
    product: sample({
      id: "p28",
      title: "Waffle-Knit Cotton Throw Blanket",
      category: "throws-blankets",
      price: 1299,
      mrp: 1999,
      rating: 4.7,
      reviews: 64,
      description: "A light, textured throw for the sofa or bed.",
      details: "Woven in a breathable waffle knit with tasselled ends. 130 × 170cm.",
      highlights: ["130 × 170cm", "Pure cotton", "Machine washable"],
    }),
  },
  {
    stock: 40,
    product: sample({
      id: "p29",
      title: "Gold-Plated Hoop Earrings with Jade Drop",
      category: "earrings",
      price: 499,
      mrp: 899,
      rating: 4.3,
      reviews: 77,
      description: "Everyday hoops with a little colour.",
      details: "Brass hoops with 18k gold plating and a jade-tone drop. Nickel-free and lightweight.",
      highlights: ["18k gold plated", "Nickel-free", "Lightweight, 6g"],
    }),
  },
  {
    stock: 0,
    product: sample({
      id: "p30",
      title: "Pure Cotton Block-Print Stole",
      category: "scarves-stoles",
      price: 599,
      mrp: 999,
      rating: 4.5,
      reviews: 45,
      description: "Hand block-printed in Jaipur.",
      details: "Soft mul cotton stole, hand block-printed with natural dyes. 70 × 200cm with tasselled edges.",
      highlights: ["70 × 200cm", "Hand block-printed", "Natural dyes"],
      options: [{ name: "Colour", values: [{ label: "Rose", hex: "#D98AA9" }, { label: "Indigo", hex: "#3B4F8C" }] }],
      variants: [
        { id: "p30--rose", values: ["Rose"], price: 599, mrp: 999 },
        { id: "p30--indigo", values: ["Indigo"], price: 649, mrp: 999 },
      ],
    }),
  },
  {
    stock: 12,
    product: sample({
      id: "p31",
      title: "Self-Care Gift Hamper",
      category: "gift-hampers",
      price: 2499,
      mrp: 3499,
      rating: 4.8,
      reviews: 38,
      description: "A ready-to-gift basket of AURA favourites.",
      details: "A woven basket with a body butter, soy candle, face mist and a handwritten note. Gift-wrapped at no extra cost.",
      highlights: ["Free gift wrap & note", "4 full-size favourites", "Reusable woven basket"],
    }),
  },
  {
    stock: 25,
    product: sample({
      id: "p32",
      title: "AURA Signature Gift Box",
      category: "gift-sets",
      price: 1499,
      mrp: 1999,
      rating: 4.6,
      reviews: 29,
      description: "Our bestsellers in a keepsake box.",
      details: "A face serum, lip balm and mini candle in a rigid keepsake box with a satin ribbon.",
      highlights: ["Keepsake box", "3 bestsellers", "Ready to gift"],
    }),
  },
];
/** Variant stock for the samples with options */
const SAMPLE_VARIANT_STOCK: Inventory = { "p27--single": 10, "p27--double": 16, "p27--king": 8, "p30--rose": 20, "p30--indigo": 12 };

export interface PresetPlan {
  newMain: CategoryPreset[];
  newSubs: { parent: string; sub: SubPreset }[];
  /** product id → subcategory id */
  moves: { id: string; title: string; to: string }[];
  samples: Product[];
}

/** What applying the presets would change, without changing anything */
export function planPresets(content: StoreContent, opt: { sortProducts: boolean; addSamples: boolean; skip?: Set<string> }): PresetPlan {
  const have = new Set(content.categories.map((c) => c.id));
  const presets = SUGGESTED_CATEGORIES.filter((p) => !opt.skip?.has(p.id));
  const newMain = presets.filter((p) => !have.has(p.id));
  const newSubs = presets.flatMap((p) => p.subs.filter((s) => !have.has(s.id)).map((sub) => ({ parent: p.id, sub })));

  const moves: PresetPlan["moves"] = [];
  if (opt.sortProducts)
    for (const p of content.products) {
      const preset = presets.find((x) => x.id === p.category);
      if (!preset) continue; // already in a subcategory, or a category of their own
      const hit = preset.subs.find((s) => s.match?.test(p.title.toLowerCase()));
      if (hit) moves.push({ id: p.id, title: p.title, to: hit.id });
    }

  const productIds = new Set(content.products.map((p) => p.id));
  const presetSubs = new Set(presets.flatMap((p) => p.subs.map((s) => s.id)));
  const samples = opt.addSamples
    ? SAMPLE_PRODUCTS.map((s) => s.product).filter((p) => !productIds.has(p.id) && presetSubs.has(p.category))
    : [];
  return { newMain, newSubs, moves, samples };
}

/** Applies a plan to a copy of the content. Returns the new content and stock for the samples. */
export function applyPresets(content: StoreContent, plan: PresetPlan): { content: StoreContent; stock: Inventory } {
  const d: StoreContent = JSON.parse(JSON.stringify(content));
  const sampleIds = new Set(plan.samples.map((p) => p.id));

  for (const p of plan.newMain) {
    const usesSample = SAMPLE_PRODUCTS.some((s) => sampleIds.has(s.product.id) && s.product.image === p.image);
    d.categories.push({ id: p.id, label: p.label, tint: p.tint || TINTS[d.categories.length % TINTS.length].cls, image: usesSample ? p.image ?? "" : "", hidden: false });
  }
  for (const { parent, sub } of plan.newSubs) d.categories.push({ id: sub.id, label: sub.label, image: "", tint: "bg-aura-sand", hidden: false, parent });
  // subcategories right after their main category, in the suggested order
  const order = new Map(SUGGESTED_CATEGORIES.flatMap((p) => p.subs.map((s, i) => [s.id, i] as const)));
  const cats: Category[] = d.categories;
  d.categories = cats
    .filter((c) => !c.parent)
    .flatMap((t) => [t, ...cats.filter((c) => c.parent === t.id).sort((a, b) => (order.get(a.id) ?? 99) - (order.get(b.id) ?? 99))]);

  for (const m of plan.moves) {
    const p = d.products.find((x) => x.id === m.id);
    if (p) p.category = m.to;
  }
  const stock: Inventory = {};
  for (const p of plan.samples) {
    d.products.push({ ...p, createdAt: Date.now() });
    const s = SAMPLE_PRODUCTS.find((x) => x.product.id === p.id)!;
    if (p.variants.length) for (const v of p.variants) stock[v.id] = SAMPLE_VARIANT_STOCK[v.id] ?? 10;
    else stock[p.id] = s.stock;
  }
  return { content: normalizeContent(d), stock };
}
