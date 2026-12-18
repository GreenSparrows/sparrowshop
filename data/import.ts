/**
 * Product import from marketplace / store exports.
 *
 * Reads CSV, TSV or TXT files from Amazon (inventory files, flat-file templates,
 * listing reports), Flipkart, Meesho, Shopify, WooCommerce, our own template or
 * any spreadsheet with sensible headings. Columns are matched automatically and
 * can be changed in Admin → Products → Import. Runs in the browser.
 */

import { cleanMarketLink, slugify, variantId, type Inventory, type MarketLinks, type Product, type ProductOption, type Variant } from "./products";

/* ------------------------------------------------------------------ */
/* Reading the file                                                    */
/* ------------------------------------------------------------------ */

/** Decodes a file as UTF-8, falling back to Windows-1252 (common in Excel / Amazon .txt exports). */
export function decodeFile(buf: ArrayBuffer): string {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    text = new TextDecoder("windows-1252").decode(buf);
  }
  return text.replace(/^﻿/, "");
}

function guessDelimiter(text: string): string {
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).slice(0, 15);
  const score = (d: string) => {
    const counts = lines.map((l) => l.split(d).length - 1).sort((a, b) => a - b);
    return counts[Math.floor(counts.length / 2)] ?? 0;
  };
  const tab = score("\t");
  const comma = score(",");
  const semi = score(";");
  if (tab >= 1 && tab >= comma / 3) return "\t";
  return semi > comma ? ";" : ",";
}

/** Splits CSV/TSV text into rows. A quote only starts a quoted cell at the beginning of the cell. */
export function parseTable(text: string, delimiter = guessDelimiter(text)): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let atStart = true;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
      continue;
    }
    if (ch === '"' && atStart) {
      quoted = true;
      atStart = false;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
      atStart = true;
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      atStart = true;
    } else {
      cell += ch;
      atStart = false;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

/* ------------------------------------------------------------------ */
/* Column matching                                                     */
/* ------------------------------------------------------------------ */

export type SingleField =
  | "title"
  | "sku"
  | "group"
  | "parentChild"
  | "price"
  | "mrp"
  | "stock"
  | "category"
  | "brand"
  | "description"
  | "image"
  | "rating"
  | "reviews"
  | "status"
  | "amazonUrl"
  | "asin"
  | "flipkartUrl"
  | "fsn"
  | "meeshoUrl";
export type MultiField = "highlights" | "images";

/** Normalised heading: lower case letters and digits only ("Item Name" → "itemname") */
export const norm = (h: string) =>
  h
    .toLowerCase()
    .replace(/\((inr|rs\.?|₹|rupees|in rs\.?)\)|₹/g, "")
    .replace(/[^a-z0-9]/g, "")
    .replace(/(inr|rupees)$/, "");

export const SINGLE_FIELDS: { key: SingleField; label: string; hint: string; aliases: string[] }[] = [
  {
    key: "title",
    label: "Product name",
    hint: "Required",
    aliases: ["title", "itemname", "productname", "producttitle", "name", "listingtitle", "productnameenglish", "itemtitle", "catalogname"],
  },
  { key: "price", label: "Selling price", hint: "Required for each item you sell", aliases: ["yoursellingprice", "sellingprice", "standardprice", "meeshoprice", "variantprice", "saleprice", "offerprice", "yourprice", "ourprice", "finalprice", "price", "sp"] },
  { key: "mrp", label: "MRP", hint: "Crossed-out price; empty = no discount", aliases: ["mrp", "maximumretailprice", "listprice", "variantcompareatprice", "compareatprice", "regularprice", "maxretailprice", "productmrp"] },
  { key: "sku", label: "SKU", hint: "Used to update products on a later import", aliases: ["sellerskuid", "sellersku", "itemsku", "variantsku", "sku", "skuid", "skucode", "sellerskucode", "merchantsku", "productsku", "styleskuid"] },
  { key: "group", label: "Parent SKU / group", hint: "Rows with the same value become one product with variants", aliases: ["parentsku", "handle", "groupid", "stylecode", "styleid", "parentid", "familyid", "variationgroup", "productgroupid", "stylenumber", "parent", "parentasin"] },
  { key: "parentChild", label: "Parent / child", hint: "Amazon “parent_child”, WooCommerce “Type”", aliases: ["parentchild", "parentage", "parentagelevel", "type"] },
  { key: "stock", label: "Stock", hint: "Empty cells keep stock as it is", aliases: ["quantity", "stock", "variantinventoryqty", "inventory", "inventoryquantity", "stockqty", "availablequantity", "fulfillablequantity", "stockquantity", "inventorycount", "sellablequantity", "qty", "instock"] },
  { key: "category", label: "Category", hint: "Matched to your categories in the next step", aliases: ["category", "productcategory", "itemtypekeyword", "itemtype", "producttype", "vertical", "categories", "subcategory", "feedproducttype", "categorypath"] },
  { key: "description", label: "Description", hint: "HTML is turned into plain text", aliases: ["productdescription", "description", "bodyhtml", "body", "itemdescription", "longdescription", "shortdescription", "productdetails"] },
  { key: "image", label: "Main image", hint: "Image link (URL)", aliases: ["mainimageurl", "imagesrc", "mainimage", "imageurl", "image1", "imageurl1", "mainimageurl1", "productimage", "images", "image", "frontimage", "imagelink"] },
  { key: "brand", label: "Brand", hint: "Added as the first highlight", aliases: ["brandname", "brand", "vendor", "manufacturer"] },
  { key: "rating", label: "Rating", hint: "0–5", aliases: ["rating", "averagerating", "stars"] },
  { key: "reviews", label: "Reviews count", hint: "", aliases: ["reviews", "reviewcount", "ratingcount", "numberofreviews"] },
  { key: "status", label: "Status", hint: "live / draft (Shopify: active / draft)", aliases: ["status", "listingstatus", "published"] },
  { key: "asin", label: "Amazon ASIN", hint: "Makes a “Buy on Amazon” button", aliases: ["asin1", "asin", "amazonasin"] },
  { key: "amazonUrl", label: "Amazon link", hint: "Product page link on Amazon", aliases: ["amazonlink", "amazonurl", "amazonproducturl", "amazonproductlink"] },
  { key: "fsn", label: "Flipkart FSN", hint: "Makes a “Buy on Flipkart” button", aliases: ["fsn", "flipkartserialnumber", "flipkartfsn"] },
  { key: "flipkartUrl", label: "Flipkart link", hint: "Product page link on Flipkart", aliases: ["flipkartlink", "flipkarturl", "flipkartproducturl", "flipkartproductlink"] },
  { key: "meeshoUrl", label: "Meesho link", hint: "Product page link on Meesho", aliases: ["meesholink", "meeshourl", "meeshoproducturl", "meeshoproductlink"] },
];

const MULTI_PATTERNS: Record<MultiField, RegExp> = {
  highlights: /^(bulletpoint\d*|keyfeatures?\d*|highlights?\d*|keyproductfeatures\d*|feature\d+|productfeatures?\d*)$/,
  images: /^(otherimageurl\d*|otherimage\d*|image\d+|imageurl\d+|imagesrc\d+|additionalimage(url|link)?\d*|variantimage|backimage|sideimage|swatchimageurl|galleryimage\d*)$/,
};

/** Columns that hold variant values like colour or size. nameCol: a column that holds the option's name (Shopify, WooCommerce). */
export interface OptionMap {
  col: number;
  name: string;
  nameCol: number;
}

export interface Mapping {
  single: Partial<Record<SingleField, number>>;
  multi: Record<MultiField, number[]>;
  options: OptionMap[];
}

export interface Sheet {
  headers: string[];
  rows: string[][];
  /** 1-based line number in the file for each row (for messages) */
  lines: number[];
  platform: string;
}

const ALL_ALIASES = new Set(SINGLE_FIELDS.flatMap((f) => f.aliases));
const OPTION_ALIASES = ["colorname", "colour", "color", "colourname", "shade", "colorfamily", "colormap", "sizename", "size", "sizemap", "productsize", "pattern", "material", "style"];
const headingScore = (row: string[]) =>
  row.filter((c) => {
    const n = norm(c);
    return n && (ALL_ALIASES.has(n) || OPTION_ALIASES.includes(n) || MULTI_PATTERNS.highlights.test(n) || MULTI_PATTERNS.images.test(n) || /^option\dvalue$/.test(n));
  }).length;

export function detectPlatform(headers: string[]): string {
  const h = new Set(headers.map(norm));
  const has = (...k: string[]) => k.some((x) => h.has(x));
  if (has("handle") && has("variantprice", "option1name")) return "Shopify";
  if (has("regularprice") && has("attribute1name", "attribute1values", "type")) return "WooCommerce";
  if (has("meeshoprice")) return "Meesho";
  if (has("yoursellingprice", "fsn", "flipkartserialnumber", "sellerskuid")) return "Flipkart";
  if (has("itemsku", "feedproducttype", "parentchild", "asin1", "standardprice") || (has("sellersku") && has("itemname"))) return "Amazon";
  if (has("title") && has("category") && has("price")) return "AURA template";
  return "Spreadsheet";
}

/**
 * Amazon reports are tab-separated. Opened in Excel and saved as CSV, every
 * line can end up as one cell holding the tabs, with parts of the text split
 * off into extra cells wherever there was a space. This puts each line back
 * together so it can be read as the tab-separated file it really is.
 */
export function unwrapTabbedCsv(text: string): string | null {
  const rows = parseTable(text, ",");
  const first = rows[0] ?? [];
  const firstCell = first.find((c) => c.trim()) ?? "";
  if ((firstCell.match(/\t/g) ?? []).length < 3) return null;
  return rows
    .map((r) => {
      const cells = [...r];
      while (cells.length && !cells[cells.length - 1].trim()) cells.pop();
      return cells.join(" ");
    })
    .join("\n");
}

/** Finds the heading row (Amazon templates have a few lines above it) and the data rows below. */
export function readSheet(text: string): Sheet {
  const unwrapped = unwrapTabbedCsv(text);
  const table = unwrapped !== null ? parseTable(unwrapped, "\t") : parseTable(text);
  let best = 0;
  let bestScore = -1;
  table.slice(0, 15).forEach((r, i) => {
    const s = headingScore(r);
    if (s > bestScore) {
      best = i;
      bestScore = s;
    }
  });
  const headers = (table[best] ?? []).map((h) => h.trim());
  let start = best + 1;
  // Amazon templates repeat the headings as labels on the next line(s)
  while (start < table.length && start <= best + 3 && headingScore(table[start]) >= Math.max(2, bestScore / 2)) start++;
  const rows = table.slice(start).map((r) => headers.map((_, i) => (r[i] ?? "").trim()));
  return { headers, rows, lines: rows.map((_, i) => start + i + 1), platform: detectPlatform(headers) };
}

const titleCase = (s: string) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());

export function autoMap(headers: string[]): Mapping {
  const n = headers.map(norm);
  const used = new Set<number>();
  const single: Mapping["single"] = {};
  for (const f of SINGLE_FIELDS) {
    for (const a of f.aliases) {
      const i = n.findIndex((h, j) => h === a && !used.has(j));
      if (i >= 0) {
        // WooCommerce: "Sale price" is the selling price only alongside "Regular price"; "Type" is parent/child only there
        if (f.key === "parentChild" && a === "type" && !n.includes("regularprice")) continue;
        single[f.key] = i;
        used.add(i);
        break;
      }
    }
  }
  // WooCommerce: selling price is "Sale price" if present, otherwise "Regular price"
  if (single.price === undefined && single.mrp !== undefined && n[single.mrp] === "regularprice") single.price = single.mrp;

  const multi: Mapping["multi"] = { highlights: [], images: [] };
  n.forEach((h, i) => {
    if (used.has(i)) return;
    if (MULTI_PATTERNS.highlights.test(h)) multi.highlights.push(i);
    else if (MULTI_PATTERNS.images.test(h)) multi.images.push(i);
  });

  const options: OptionMap[] = [];
  // Shopify "Option1 Name/Value", WooCommerce "Attribute 1 name/value(s)"
  for (let k = 1; k <= 3; k++) {
    const val = n.findIndex((h) => h === `option${k}value` || h === `attribute${k}values` || h === `attribute${k}value`);
    const nameCol = n.findIndex((h) => h === `option${k}name` || h === `attribute${k}name`);
    if (val >= 0) options.push({ col: val, name: "", nameCol });
  }
  if (!options.length) {
    const colour = ["colorname", "colourname", "colour", "color", "shade", "colorfamily", "colormap"].map((a) => n.indexOf(a)).find((i) => i >= 0);
    const size = ["sizename", "size", "productsize", "sizemap"].map((a) => n.indexOf(a)).find((i) => i >= 0);
    if (colour !== undefined) options.push({ col: colour, name: "Colour", nameCol: -1 });
    if (size !== undefined) options.push({ col: size, name: "Size", nameCol: -1 });
  }
  return { single, multi, options };
}

/* ------------------------------------------------------------------ */
/* Turning rows into products                                          */
/* ------------------------------------------------------------------ */

export const parseMoney = (s: string) => {
  const t = s.replace(/[^\d.,-]/g, "");
  // "1,299.00" → 1299 ; "1.299,00" → 1299
  const clean = /,\d{1,2}$/.test(t) && !t.includes(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  const v = parseFloat(clean);
  return Number.isFinite(v) && v >= 0 ? Math.round(v * 100) / 100 : NaN;
};

export function htmlToText(s: string) {
  return s
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\s*li[^>]*>/gi, "\n• ")
    .replace(/<\/\s*(p|div|li|h\d|ul|ol|tr)\s*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Image links in a cell (some exports put several in one cell) */
const imageLinks = (cell: string) =>
  cell
    .split(/[\s,|;]+(?=https?:\/\/)/)
    .map((x) => x.trim().replace(/[,;|]+$/, ""))
    .filter((x) => /^https?:\/\/\S+$/i.test(x) || /^\/\S+$/.test(x));

export interface ImportOptions {
  existing: Product[];
  /** Category id for a raw category cell ("" when no category column) */
  categoryFor: (raw: string) => string;
  /** For rows without a category: guess one from the product name ("" = no guess) */
  guessFromTitle?: (title: string) => string;
  /** New products: live or draft (unless the file has a status column) */
  status: "live" | "draft";
  /** What to do when a product already exists (same SKU or name) */
  onMatch: "update" | "skip";
  /** Stock to give new items whose stock cell is empty */
  defaultStock: number;
  /** Existing products keep the Price and MRP set in the admin (new products always use the file) */
  keepPrices?: boolean;
}

export interface ImportItem {
  product: Product;
  stock: Inventory;
  /** id of the existing product this updates */
  updates?: string;
  skipped?: boolean;
  lines: number[];
  missingStock: boolean;
}

export interface ImportIssue {
  line: number;
  message: string;
}

export interface ImportResult {
  items: ImportItem[];
  issues: ImportIssue[];
}

export function categoryValues(sheet: Sheet, m: Mapping): string[] {
  const c = m.single.category;
  if (c === undefined) return [];
  return [...new Set(sheet.rows.map((r) => r[c]).filter(Boolean))].slice(0, 200);
}

/** "Beauty > Skin Care > Serums" → "Serums" */
export const lastSegment = (raw: string) =>
  raw
    .split(/\s*(?:>|\/|\\|»|\|)\s*/)
    .filter(Boolean)
    .pop() ?? raw;

/** Best existing category for a raw value, or "" */
export function guessCategory(raw: string, categories: { id: string; label: string }[]) {
  const parts = raw.split(/\s*(?:>|\/|\\|»|\|)\s*/).filter(Boolean).reverse();
  for (const p of parts) {
    const s = slugify(p);
    const hit =
      categories.find((c) => c.id === s || slugify(c.label) === s) ??
      categories.find((c) => s.length > 3 && (s.startsWith(c.id) || c.id.startsWith(s) || slugify(c.label).includes(s) || s.includes(slugify(c.label))));
    if (hit) return hit.id;
  }
  // common marketplace words for the usual store categories
  const words = slugify(raw);
  for (const [id, re] of CATEGORY_WORDS) if (re.test(words) && categories.some((c) => c.id === id)) return id;
  return "";
}

/**
 * Guess a category from a product name: subcategories first (most specific),
 * then main categories, matched on the main word of their name — "Reed
 * Diffusers" matches "Aroma Essential Oil Diffuser". "" when nothing fits.
 */
export function guessCategoryFromTitle(title: string, categories: { id: string; label: string; parent?: string }[]) {
  const single = (w: string) => (/(ss|sh|ch|x)es$/.test(w) ? w.slice(0, -2) : /[^s]s$/.test(w) ? w.slice(0, -1) : w);
  const GENERIC = new Set(["set", "kit", "combo", "care", "art", "essential", "accessory", "accessorie", "decor", "wear", "general", "item", "daily", "home", "and", "the", "for"]);
  const titleWords = new Set(slugify(title).split("-").map(single));
  let best = { id: "", score: 0 };
  const ordered = [...categories.filter((c) => c.parent), ...categories.filter((c) => !c.parent)];
  for (const c of ordered) {
    // the main word of each part of the name: "Bottles & Tumblers" → bottle, tumbler
    const parts = c.label.split(/&|,|\band\b/i).map((part) => slugify(part).split("-").filter((w) => w.length >= 3).map(single));
    const heads = parts.map((ws) => ws[ws.length - 1]).filter((w) => w && !GENERIC.has(w));
    if (!heads.some((h) => titleWords.has(h))) continue;
    const words = new Set(parts.flat().filter((w) => !GENERIC.has(w)));
    const score = [...words].filter((w) => titleWords.has(w)).length + (c.parent ? 0.5 : 0);
    if (score > best.score) best = { id: c.id, score };
  }
  if (best.id) return best.id;
  // last try: common words, matched only at the start of a word ("steel" must not match "tee")
  const ws = slugify(title).split("-");
  for (const [id, re] of CATEGORY_WORDS)
    if (categories.some((c) => c.id === id) && ws.some((w) => w.search(new RegExp(re.source.replace(/\\b/g, ""))) === 0)) return id;
  return "";
}

const CATEGORY_WORDS: [string, RegExp][] = [
  ["candles", /candle|diffuser|fragrance-oil/],
  ["mats", /\bmat|rug|carpet|runner|doormat/],
  ["bath-body", /bath|towel|soap|body-wash|shower|loofah/],
  ["skincare", /serum|cream|lotion|moisturi|face|skin|beauty|cosmetic|sunscreen|toner|cleanser|lip/],
  ["apparel", /kurta|shirt|dress|apparel|cloth|top|tee|saree|sari|legging|trouser|pant|jean|jacket|ethnic|fashion/],
  ["bags", /bag|tote|backpack|wallet|purse|clutch|sling/],
  ["travel", /travel|luggage|suitcase|pouch|organi[sz]er/],
  ["wall-art", /wall-art|painting|poster|frame|print/],
  ["home-decor", /decor|vase|cushion|lamp|planter|pot|clock|showpiece|kitchen|mug|home/],
  ["essentials", /bottle|essential|daily|utility/],
];

const PARENT_RE = /^(parent|variable|grouped)$/i;
const NO_OPTION = /^(default title|default|title|n\/a|na|none|-)$/i;

export function buildImport(sheet: Sheet, m: Mapping, opt: ImportOptions): ImportResult {
  const issues: ImportIssue[] = [];
  const get = (r: string[], k: SingleField) => (m.single[k] === undefined ? "" : r[m.single[k]!] ?? "");
  const H = sheet.headers.map(norm);
  const idCol = H.indexOf("id");

  // WooCommerce variations point to their parent as "id:123"
  const byWooId = new Map<string, string[]>();
  if (idCol >= 0) for (const r of sheet.rows) if (r[idCol]) byWooId.set(r[idCol], r);

  const skuOrTitle = (r: string[]) => get(r, "sku") || get(r, "title");
  const isParent = (r: string[]) => PARENT_RE.test(get(r, "parentChild"));
  const optionValues = (r: string[]) => m.options.map((o) => r[o.col] ?? "").map((v) => (NO_OPTION.test(v) ? "" : v));

  const stripOptions = (title: string, values: string[]) => {
    let t = title;
    for (const v of values.filter(Boolean)) t = t.replace(new RegExp(`[\\s,(\\[-]+${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[\\s,)\\]/|-])[)\\]]?`, "ig"), "");
    return t.replace(/[\s,\-–|/]+$/, "").replace(/\(\s*\)/g, "").trim() || title;
  };

  // 1. group rows into products
  const groups = new Map<string, { rows: string[][]; lines: number[] }>();
  sheet.rows.forEach((r, i) => {
    const line = sheet.lines[i];
    if (!get(r, "title") && !get(r, "group") && !get(r, "sku")) return;
    let key: string;
    let g = get(r, "group");
    const woo = /^id:(\d+)$/i.exec(g);
    if (woo) {
      const p = byWooId.get(woo[1]);
      g = p ? skuOrTitle(p) : g;
    }
    if (isParent(r)) key = skuOrTitle(r);
    else if (g) key = g;
    else if (m.options.length && optionValues(r).some(Boolean) && get(r, "title")) key = "t:" + stripOptions(get(r, "title"), optionValues(r)).toLowerCase();
    else key = `row:${i}`;
    key = key.toLowerCase();
    const grp = groups.get(key) ?? { rows: [], lines: [] };
    grp.rows.push(r);
    grp.lines.push(line);
    groups.set(key, grp);
  });

  // 2. build each product
  const taken = new Set(opt.existing.map((p) => p.id));
  const bySku = new Map<string, Product>();
  for (const p of opt.existing) {
    if (p.sku) bySku.set(p.sku.toLowerCase(), p);
    for (const v of p.variants) if (v.sku) bySku.set(v.sku.toLowerCase(), p);
  }
  const byTitle = new Map(opt.existing.map((p) => [p.title.toLowerCase(), p]));
  const items: ImportItem[] = [];

  const emit = (rows: string[][], lines: number[], groupKey: string) => {
    const parents = rows.filter(isParent);
    let sellable = rows.filter((r) => !isParent(r));
    const head = parents[0] ?? rows[0];

    // rows without a usable price can't be sold
    sellable = sellable.filter((r) => {
      const priceRaw = get(r, "price") || get(r, "mrp");
      // Shopify adds rows that only carry an extra photo
      if (!priceRaw && !get(r, "sku") && !optionValues(r).some(Boolean)) return false;
      const p = parseMoney(priceRaw);
      if (!(p > 0)) {
        issues.push({ line: lines[rows.indexOf(r)], message: priceRaw ? `Price “${priceRaw}” isn't a number — row skipped` : "No price — row skipped" });
        return false;
      }
      return true;
    });
    if (!sellable.length) return;

    // options that actually vary inside this product
    const optNames = m.options.map((o) => {
      if (o.nameCol >= 0) {
        const n = rows.map((r) => r[o.nameCol]).find((v) => v && !NO_OPTION.test(v));
        return n ? titleCase(n) : "";
      }
      return o.name;
    });
    const valuesOf = (r: string[]) => optionValues(r);
    let active = m.options.map((_, k) => k).filter((k) => optNames[k] && sellable.some((r) => valuesOf(r)[k]));
    if (sellable.length < 2) active = [];
    if (sellable.length > 1 && !active.length) {
      // several sellable rows but nothing tells them apart: import each as its own product
      sellable.forEach((r) => emit([r], [lines[rows.indexOf(r)]], ""));
      return;
    }
    if (active.length > 3) {
      issues.push({ line: lines[0], message: "Only 3 options per product are supported — extra options ignored" });
      active = active.slice(0, 3);
    }

    // title
    const rawTitle = get(head, "title") || rows.map((r) => get(r, "title")).find(Boolean) || "";
    if (!rawTitle) {
      issues.push({ line: lines[0], message: "No product name — skipped" });
      return;
    }
    const title = (parents.length || active.length === 0 ? rawTitle : stripOptions(rawTitle, valuesOf(head))).slice(0, 160);

    // category, text, images
    const rawCat = rows.map((r) => get(r, "category")).find(Boolean) ?? "";
    const category = rawCat ? opt.categoryFor(rawCat) : opt.guessFromTitle?.(title) || opt.categoryFor("");
    const descRaw = rows.map((r) => get(r, "description")).find(Boolean) ?? "";
    const details = htmlToText(descRaw).slice(0, 5000);
    const description = (details.split(/\n|(?<=[.!?])\s/)[0] ?? "").slice(0, 200);
    const brand = rows.map((r) => get(r, "brand")).find(Boolean);
    const highlights = [
      ...(brand ? [`Brand: ${brand}`] : []),
      ...m.multi.highlights.flatMap((c) => (head[c] || sellable[0][c] || "").split(/\n|\s\|\s|•/)),
    ]
      .map((h) => htmlToText(h).replace(/^[-•*\s]+/, "").slice(0, 160))
      .filter(Boolean)
      .filter((h, i, a) => a.indexOf(h) === i)
      .slice(0, 10);

    const mainOf = (r: string[]) => (m.single.image === undefined ? [] : imageLinks(r[m.single.image] ?? ""));
    const allImages = [
      ...rows.flatMap(mainOf),
      ...rows.flatMap((r) => m.multi.images.flatMap((c) => imageLinks(r[c] ?? ""))),
    ].filter((u, i, a) => a.indexOf(u) === i);
    const image = allImages[0] ?? "";
    const gallery = allImages.slice(1, 9);

    // match an existing product
    const skus = rows.map((r) => get(r, "sku").toLowerCase()).filter(Boolean);
    const match =
      skus.map((s) => bySku.get(s)).find(Boolean) ??
      (groupKey && !groupKey.startsWith("row:") && !groupKey.startsWith("t:") ? bySku.get(groupKey) : undefined) ??
      byTitle.get(title.toLowerCase());
    const id = match ? match.id : (() => {
      const base = slugify(title) || slugify(skus[0] ?? "") || "item";
      const v = taken.has(base) ? [2, 3, 4, 5, 6, 7, 8, 9].map((n) => `${base}-${n}`).find((x) => !taken.has(x)) ?? `${base}-${Date.now().toString(36)}` : base;
      taken.add(v);
      return v;
    })();

    // options & variants
    const options: ProductOption[] = active.map((k) => ({
      name: optNames[k].slice(0, 30),
      values: [...new Set(sellable.map((r) => valuesOf(r)[k]).filter(Boolean))].slice(0, 20).map((label) => ({ label: label.slice(0, 40) })),
    }));
    const variants: Variant[] = [];
    const stock: Inventory = {};
    let missingStock = false;
    const stockOf = (r: string[]) => {
      const raw = get(r, "stock");
      if (/^(true|yes|instock)$/i.test(raw.replace(/\s/g, ""))) return undefined;
      const n = parseInt(raw.replace(/[^\d-]/g, ""), 10);
      return raw && Number.isFinite(n) ? Math.max(0, n) : undefined;
    };
    if (options.length) {
      const seen = new Set<string>();
      sellable.forEach((r) => {
        const vals = active.map((k) => valuesOf(r)[k]);
        if (vals.some((v, x) => !v || !options[x].values.some((o) => o.label === v.slice(0, 40)))) {
          issues.push({ line: lines[rows.indexOf(r)], message: `Missing ${options.map((o) => o.name.toLowerCase()).join("/")} value — row skipped` });
          return;
        }
        const values = vals.map((v) => v.slice(0, 40));
        const vid = variantId(id, values);
        if (seen.has(vid)) {
          issues.push({ line: lines[rows.indexOf(r)], message: `Duplicate ${values.join(" / ")} — row skipped` });
          return;
        }
        seen.add(vid);
        const price = parseMoney(get(r, "price")) || parseMoney(get(r, "mrp"));
        const mrp = Math.max(parseMoney(get(r, "mrp")) || 0, price);
        const own = mainOf(r)[0];
        variants.push({ id: vid, values, price, mrp, sku: get(r, "sku").slice(0, 60), image: own && own !== image ? own : "" });
        const s = stockOf(r);
        if (s === undefined) missingStock = true;
        if (s !== undefined || !match) stock[vid] = s ?? opt.defaultStock;
      });
    }
    const first = variants.length ? variants.reduce((a, b) => (b.price < a.price ? b : a)) : null;
    const single = sellable[0];
    const price = first ? first.price : parseMoney(get(single, "price")) || parseMoney(get(single, "mrp"));
    const mrp = first ? first.mrp : Math.max(parseMoney(get(single, "mrp")) || 0, price);
    if (!options.length) {
      const s = stockOf(single);
      if (s === undefined) missingStock = true;
      if (s !== undefined || !match) stock[id] = s ?? opt.defaultStock;
    }

    // other marketplaces: a link column, or built from Amazon's ASIN / Flipkart's FSN
    const firstOf = (k: SingleField) => rows.map((r) => get(r, k)).find(Boolean) ?? "";
    const asin = firstOf("asin").toUpperCase();
    const fsn = firstOf("fsn").toUpperCase();
    const links: MarketLinks = {};
    const amazon = cleanMarketLink("amazon", firstOf("amazonUrl")) || (/^[A-Z0-9]{10}$/.test(asin) ? `https://www.amazon.in/dp/${asin}` : "");
    const flipkart = cleanMarketLink("flipkart", firstOf("flipkartUrl")) || (/^[A-Z0-9]{16}$/.test(fsn) ? `https://www.flipkart.com/product/p/itm?pid=${fsn}` : "");
    const meesho = cleanMarketLink("meesho", firstOf("meeshoUrl"));
    if (amazon) links.amazon = amazon;
    if (flipkart) links.flipkart = flipkart;
    if (meesho) links.meesho = meesho;

    const statusRaw = get(head, "status").toLowerCase();
    const status: Product["status"] = statusRaw ? (/^(draft|inactive|archived|false|0|no|hidden|private)$/.test(statusRaw) ? "draft" : "live") : opt.status;
    const rating = Math.min(5, parseMoney(get(head, "rating")) || 0);
    const reviews = Math.round(parseMoney(get(head, "reviews")) || 0);

    let product: Product = {
      id,
      title,
      category,
      price,
      mrp,
      rating,
      reviews,
      image,
      gallery,
      description,
      details,
      highlights,
      options,
      variants,
      sku: options.length ? (parents[0] ? get(parents[0], "sku") : get(head, "group")).slice(0, 60) : get(single, "sku").slice(0, 60),
      status,
      createdAt: Date.now(),
      links,
    };

    if (match) {
      // keep what the file doesn't have
      product = {
        ...match,
        title,
        price,
        mrp,
        category: m.single.category !== undefined && rawCat ? category : match.category,
        image: image || match.image,
        gallery: gallery.length ? gallery : match.gallery,
        description: description || match.description,
        details: details || match.details,
        highlights: highlights.length ? highlights : match.highlights,
        options: options.length ? options : match.options,
        variants: options.length ? variants : match.variants,
        sku: product.sku || match.sku,
        rating: m.single.rating !== undefined && rating ? rating : match.rating,
        reviews: m.single.reviews !== undefined && reviews ? reviews : match.reviews,
        status: statusRaw ? status : match.status,
        links: { ...(match.links ?? {}), ...links },
      };
      if (!options.length && match.options.length) {
        // existing product has variants but the file has one row: update the price of every variant
        product.variants = match.variants.map((v) => ({ ...v, price, mrp }));
        delete stock[id];
      }
      if (opt.keepPrices) {
        // prices set in the admin win over the other platform's prices
        product.price = match.price;
        product.mrp = match.mrp;
        const old = new Map(match.variants.map((v) => [v.id, v]));
        product.variants = product.variants.map((v) => {
          const o = old.get(v.id);
          return o ? { ...v, price: o.price, mrp: o.mrp } : v;
        });
      }
    }

    items.push({ product, stock, updates: match?.id, skipped: !!match && opt.onMatch === "skip", lines, missingStock });
  };

  for (const [key, g] of groups) emit(g.rows, g.lines, key);

  // the same existing product matched twice: keep the first
  const seenIds = new Set<string>();
  for (const it of items) {
    if (seenIds.has(it.product.id)) {
      it.skipped = true;
      issues.push({ line: it.lines[0], message: `Same product as an earlier row (“${it.product.title}”) — skipped` });
    }
    seenIds.add(it.product.id);
  }
  return { items, issues };
}

/** A starter CSV in the format above */
export const TEMPLATE_CSV = [
  "Title,SKU,Parent SKU,Category,Price,MRP,Stock,Colour,Size,Main image,Image 2,Image 3,Description,Highlight 1,Highlight 2,Brand,Status",
  'Rose Water Face Mist 100ml,MIST-100,,Skincare,349,499,40,,,https://example.com/mist.jpg,,,"Hydrating mist with Damask rose.",Alcohol-free,Made in India,AURA,live',
  "Cotton Kurta,KURTA-RED-M,KURTA,Apparel,899,1499,10,Red,M,https://example.com/kurta-red.jpg,,,Soft cotton kurta.,100% cotton,,AURA,live",
  "Cotton Kurta,KURTA-RED-L,KURTA,Apparel,899,1499,8,Red,L,,,,,,,,",
  "Cotton Kurta,KURTA-BLUE-M,KURTA,Apparel,949,1499,5,Blue,M,https://example.com/kurta-blue.jpg,,,,,,,",
].join("\n");
