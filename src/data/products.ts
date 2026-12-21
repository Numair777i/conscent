import type { Product, Variant } from "@/types";

import bottle1 from "@/assets/bottle-1.jpg";
import bottle2 from "@/assets/bottle-2.jpg";
import bottle3 from "@/assets/bottle-3.jpg";
import bottle4 from "@/assets/bottle-4.jpg";
import SA from "@/assets/Secret-Affair-Green.jpg";
import SAbox from "@/assets/secret-affair-box.jpg";
import liar from "@/assets/Liar.webp";
import liarProduct from "@/assets/conscent-liar-1-product.jpg";
import liarHero from "@/assets/conscent-liar-2-hero.jpg";
import liarMood from "@/assets/conscent-liar-3-mood.jpg";
import lumora from "@/assets/Lumora.webp";
import satester from "@/assets/Secret-Affair.webp";
import tester1 from "@/assets/Pack-of-3.webp";
import tester2 from "@/assets/Pack-of-3-lying.webp";
import lumora1 from "@/assets/lumora-right.jpg";
import lumora2 from "@/assets/lumora-2.jpg";
import lumora3 from "@/assets/lumora-3.jpg";
import lumora4 from "@/assets/lumora-4.jpg";
import lumora5 from "@/assets/lumora-5.jpg";

export const products: Product[] = [
  {
    id: "sa",
    slug: "secret-affair",
    name: "Secret Affair",
    tagline: "Shhhh.....",
    description:
      "A dense, opulent blend of dark plum and aromatic spices melting into a velvety, resinous base of oud, amber, and sandalwood",
    family: "FRUITY/WOODY",
    intensity: "HEAVY",
    gender: "MASC",
    image: SA,
    images: [SA, SAbox],
    badge: "Best Selling",
    notes: [
      { layer: "top", name: "Sweet Plum" },
      { layer: "top", name: "Cardamom" },
      { layer: "top", name: "Citrus" },
      { layer: "heart", name: "Jasmine" },
      { layer: "heart", name: "Rose" },
      { layer: "base", name: "Creamy Sandalwood" },
      { layer: "base", name: "Dark Oud" },
      { layer: "base", name: "Amber" },
    ],
    variants: [
      {
        id: "sa-8",
        size: "8 ML",
        price: 199,
        inStock: true,
        images: [satester], // 8 ML vial photo(s)
      },
      {
        id: "sa-50",
        size: "50 ML",
        price: 699,
        compareAt: 899,
        inStock: true,
        images: [SA, SAbox], // 50 ML bottle photo(s)
      },
    ],
  },
  {
    id: "p2",
    slug: "lumora",
    name: "Lumora",
    tagline: "Sweet, juicy, airy, playful",
    description:
      "A playful, sparkling burst of crushed wild strawberries and raspberries melting into a delicate floral heart and an airy, creamy musk base.",
    family: "FRUITY FLORAL / GOURMAND",
    intensity: "MEDIUM",
    gender: "UNISEX",
    image: lumora1,
    images: [lumora2, lumora3, lumora4, lumora5],
    badge: "NEW DROP",
    notes: [
      { layer: "top", name: "Wild Strawberry" },
      { layer: "top", name: "Raspberry" },
      { layer: "top", name: "Blackberry" },
      { layer: "heart", name: "Jasmine" },
      { layer: "heart", name: "Powdery Violet" },
      { layer: "base", name: "Clean Musk" },
      { layer: "base", name: "Warm Amber" },
      { layer: "base", name: "Oakmoss" },
    ],
    variants: [
      {
        id: "p2-10",
        size: "8 ML",
        price: 199,
        inStock: true,
        images: [lumora], // 8 ML vial photo(s)
      },
      {
        id: "p2-50",
        size: "50 ML",
        price: 699,
        compareAt: 899,
        inStock: true,
        images: [lumora2, lumora3, lumora4, lumora5], // 50 ML bottle photos
      },
    ],
  },
  {
    id: "liar",
    slug: "liar",
    name: "Liar",
    tagline: "Everything you heard is true.",
    description:
      "A sharp, magnetic extrait crafted to leave an unmistakable trail long after you walk out of the room.",
    family: "WOODY / AMBER",
    intensity: "HEAVY",
    gender: "UNISEX",
    image: liarProduct,
    images: [liarProduct, liarHero, liarMood],
    badge: "NEW DROP",
    notes: [
      { layer: "top", name: " Calabrian Bergamot " },
      { layer: "top", name: "Sicilian Lemon" },
      { layer: "top", name: "Blackcurrant Leaf Accord" },
      { layer: "heart", name: "Pineapple Accord" },
      { layer: "heart", name: "Pink Pepper" },
      { layer: "heart", name: "Jasmine Accord" },
      { layer: "base", name: "Birch" },
      { layer: "base", name: "Patchouli" },
      { layer: "base", name: "Musk Accord" },
    ],
    variants: [
      {
        id: "liar-8",
        size: "8 ML",
        price: 199,
        inStock: true,
        images: [liar], // 8 ML vial photo(s)
      },
      {
        id: "liar-50",
        size: "50 ML",
        price: 699,
        compareAt: 899,
        inStock: true,
        images: [liarProduct, liarHero, liarMood], // 50 ML bottle photo(s)
      },
    ],
  },
  // {
  //   id: "p3",
  //   slug: "amber-riot",
  //   name: "AMBER RIOT",
  //   tagline: "Golden, warm, impossible to ignore.",
  //   description:
  //     "Liquid amber poured over tonka and dry woods. A cold-weather signature that reads expensive without trying.",
  //   family: "AMBER / WOODY",
  //   intensity: "MEDIUM",
  //   gender: "MASC",
  //   image: bottle3,
  //   notes: [
  //     { layer: "top", name: "Mandarin" },
  //     { layer: "top", name: "Cardamom" },
  //     { layer: "heart", name: "Labdanum" },
  //     { layer: "heart", name: "Cedar" },
  //     { layer: "base", name: "Tonka Bean" },
  //     { layer: "base", name: "Benzoin" },
  //   ],
  //   variants: [
  //     { id: "p3-10", size: "10 ML", price: 649, inStock: true },
  //     { id: "p3-50", size: "50 ML", price: 2299, inStock: true },
  //     { id: "p3-100", size: "100 ML", price: 3699, inStock: true },
  //   ],
  // },
  // {
  //   id: "p4",
  //   slug: "white-noise",
  //   name: "WHITE NOISE",
  //   tagline: "Clean skin, but louder.",
  //   description:
  //     "Musk, iris and cashmere wood. The everyday scent that makes people ask what you're wearing without knowing why.",
  //   family: "MUSK / FLORAL",
  //   intensity: "LIGHT",
  //   gender: "FEM",
  //   image: bottle4,
  //   notes: [
  //     { layer: "top", name: "Pear" },
  //     { layer: "top", name: "Aldehydes" },
  //     { layer: "heart", name: "Iris" },
  //     { layer: "heart", name: "Jasmine" },
  //     { layer: "base", name: "White Musk" },
  //     { layer: "base", name: "Cashmere Wood" },
  //   ],
  //   variants: [
  //     { id: "p4-10", size: "10 ML", price: 599, inStock: true },
  //     { id: "p4-50", size: "50 ML", price: 2099, inStock: true },
  //     { id: "p4-100", size: "100 ML", price: 3399, inStock: true },
  //   ],
  // },

  {
    id: "p6",
    slug: "trial-set",
    badge: "STARTER PACK",
    name: "TRIAL SET",
    tagline: "3 vials. Find your signature.",
    description:
      "All three CONSCENT house scents in 8ML travel vials. Credit the full amount against your first full-size bottle.",
    family: "Explore",
    intensity: "MEDIUM",
    gender: "UNISEX",
    image: tester1,
    images: [tester1, tester2, lumora, satester, liar],
    notes: [
      { layer: "top", name: "Mixed Citrus" },
      { layer: "heart", name: "Mixed Florals" },
      { layer: "base", name: "Mixed Woods" },
    ],
    variants: [
      {
        id: "p3-set",
        size: "3 x 8 ML",
        price: 399,
        compareAt: 599,
        inStock: true,
      },
    ],
  },
];

/* ==========================================================================
   CATALOG QUERY HELPERS
   ========================================================================== */

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getProductById(id: string): Product | undefined {
  return products.find((p) => p.id === id);
}

export function getAllProductSlugs(): string[] {
  return products.map((p) => p.slug);
}

export function getVariant(
  productId: string,
  variantId: string,
): Variant | undefined {
  const product = getProductById(productId);
  return product?.variants.find((v) => v.id === variantId);
}
