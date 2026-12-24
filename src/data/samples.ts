import type { Allergen, Category, Product } from '../types';

// Fictional brands and products for trying the app. Barcodes use the 200–299
// in-store prefix range so they never collide with real retail barcodes.

export const sampleCategories: Category[] = [
  { id: 'makeup', name: 'Makeup' },
  { id: 'skin', name: 'Skin care' },
  { id: 'hair', name: 'Hair care' },
  { id: 'body', name: 'Body & bath' },
  { id: 'home', name: 'Household' },
];

/** Frequent causes of contact allergy, offered as one-tap additions in Settings. */
export const commonAllergens: Omit<Allergen, 'id'>[] = [
  { name: 'Fragrance', aliases: ['parfum', 'aroma', 'perfume'] },
  { name: 'Methylisothiazolinone', aliases: ['MIT', 'MI'] },
  { name: 'Methylchloroisothiazolinone', aliases: ['MCI', 'Kathon CG'] },
  { name: 'Parabens', aliases: ['paraben'] },
  { name: 'Formaldehyde releasers', aliases: ['formaldehyde', 'DMDM Hydantoin', 'Quaternium-15', 'Imidazolidinyl Urea', 'Diazolidinyl Urea', 'Bronopol'] },
  { name: 'Cocamidopropyl Betaine', aliases: [] },
  { name: 'Lanolin', aliases: ['wool wax', 'wool alcohol', 'lanolin alcohol'] },
  { name: 'Propylene Glycol', aliases: [] },
  { name: 'Linalool', aliases: [] },
  { name: 'Limonene', aliases: [] },
  { name: 'Paraphenylenediamine', aliases: ['PPD', 'p-phenylenediamine'] },
  { name: 'Benzisothiazolinone', aliases: ['BIT'] },
];

function ean13(n: number): string {
  const base = String(2000000000000 + n * 7919).slice(0, 12);
  const sum = [...base].reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0);
  return base + ((10 - (sum % 10)) % 10);
}

type Row = [name: string, brand: string, categoryId: string, kind: string, ingredients: string, tags: string];

const rows: Row[] = [
  // Mascara
  ['Volume Rise Mascara', 'Lumen & Lash', 'makeup', 'Mascara', 'Aqua, Paraffin, Glyceryl Stearate, Acacia Senegal Gum, Stearic Acid, Cera Alba, Copernicia Cerifera Cera, Triethanolamine, Phenoxyethanol, Methylparaben, Propylparaben, Parfum, CI 77499', 'volumizing, black'],
  ['Sensitive Eyes Mascara', 'Petal Lab', 'makeup', 'Mascara', 'Aqua, Cera Alba, Copernicia Cerifera Cera, Glyceryl Stearate, Acacia Senegal Gum, Hydroxyethylcellulose, Caprylyl Glycol, Ethylhexylglycerin, CI 77499', 'volumizing, black, fragrance-free, sensitive eyes'],
  ['Lengthen Fiber Mascara', 'Bare Theory', 'makeup', 'Mascara', 'Aqua, Copernicia Cerifera Cera, Synthetic Beeswax, Glyceryl Stearate, Nylon-6, Rayon, Phenoxyethanol, Sodium Dehydroacetate, CI 77499', 'lengthening, black'],
  ['Waterproof Lash Mascara', 'Clearwell', 'makeup', 'Mascara', 'Isododecane, Cera Microcristallina, Copernicia Cerifera Cera, Disteardimonium Hectorite, Propylene Carbonate, Methylparaben, Propylparaben, Methylisothiazolinone, CI 77499', 'waterproof, black'],
  ['Tubing Mascara Brown', 'Northfern', 'makeup', 'Mascara', 'Aqua, Acrylates Copolymer, Butylene Glycol, Cetyl Alcohol, Phenoxyethanol, Ethylhexylglycerin, CI 77491, CI 77499', 'tubing, brown, lengthening, waterproof'],
  // Eyeliner
  ['Precision Liquid Liner', 'Lumen & Lash', 'makeup', 'Eyeliner', 'Aqua, Styrene/Acrylates Copolymer, Butylene Glycol, Methylisothiazolinone, Phenoxyethanol, Parfum, CI 77266', 'liquid, black'],
  ['Soft Kohl Pencil', 'Petal Lab', 'makeup', 'Eyeliner', 'Hydrogenated Vegetable Oil, Cera Alba, Tocopherol, Mica, CI 77499', 'pencil, black, sensitive eyes'],
  ['Felt Tip Liner', 'Bare Theory', 'makeup', 'Eyeliner', 'Aqua, Acrylates Copolymer, Butylene Glycol, Phenoxyethanol, Ethylhexylglycerin, CI 77266', 'liquid, black'],
  // Lipstick
  ['Velvet Lip Rouge', 'Hush Botanics', 'makeup', 'Lipstick', 'Ricinus Communis Seed Oil, Cera Alba, Lanolin, Euphorbia Cerifera Cera, Parfum, Tocopherol, CI 15850, CI 77891', 'red, matte'],
  ['Clean Satin Lipstick', 'Bare Theory', 'makeup', 'Lipstick', 'Ricinus Communis Seed Oil, Euphorbia Cerifera Cera, Butyrospermum Parkii Butter, Tocopherol, CI 77491, CI 77891', 'red, satin'],
  ['Tinted Lip Balm', 'Clearwell', 'makeup', 'Lipstick', 'Petrolatum, Ozokerite, Paraffinum Liquidum, Aroma, Benzyl Alcohol, CI 15850', 'tinted, balm'],
  // Foundation
  ['Second Skin Foundation', 'Northfern', 'makeup', 'Foundation', 'Aqua, Cyclopentasiloxane, Titanium Dioxide, Glycerin, Dimethicone, Phenoxyethanol, Parfum, CI 77491, CI 77492, CI 77499', 'liquid, medium coverage'],
  ['Calm Cover Foundation', 'Petal Lab', 'makeup', 'Foundation', 'Aqua, Dimethicone, Glycerin, Titanium Dioxide, Zinc Oxide, Caprylyl Glycol, CI 77491, CI 77492, CI 77499', 'liquid, medium coverage, sensitive skin'],
  ['Dewy Skin Tint', 'Lumen & Lash', 'makeup', 'Foundation', 'Aqua, Butylene Glycol, Propylene Glycol, Niacinamide, Methylchloroisothiazolinone, Methylisothiazolinone, Parfum, CI 77491, CI 77492', 'tint, light coverage'],
  // Moisturizer
  ['Oat Barrier Cream', 'Oak & Oat', 'skin', 'Moisturizer', 'Aqua, Avena Sativa Kernel Flour, Glycerin, Cetearyl Alcohol, Butyrospermum Parkii Butter, Ceramide NP, Sodium Benzoate', 'rich, sensitive skin, fragrance-free'],
  ['Daily Hydra Gel', 'Clearwell', 'skin', 'Moisturizer', 'Aqua, Glycerin, Propylene Glycol, Carbomer, Methylparaben, DMDM Hydantoin, Parfum', 'gel, light'],
  ['Rose Night Cream', 'Hush Botanics', 'skin', 'Moisturizer', 'Aqua, Prunus Amygdalus Dulcis Oil, Lanolin, Cetyl Alcohol, Rosa Damascena Flower Oil, Linalool, Geraniol, Citronellol', 'rich, night'],
  ['Water Gel Moisturizer', 'Petal Lab', 'skin', 'Moisturizer', 'Aqua, Glycerin, Sodium Hyaluronate, Carbomer, Caprylyl Glycol, Ethylhexylglycerin', 'gel, light, fragrance-free'],
  // Sunscreen
  ['Mineral Sunscreen SPF 50', 'Saltmarsh', 'skin', 'Sunscreen', 'Zinc Oxide, Caprylic/Capric Triglyceride, Aqua, Glycerin, Tocopherol, Ethylhexylglycerin', 'mineral, spf 50, fragrance-free'],
  ['Sport Sunscreen SPF 30', 'Northfern', 'skin', 'Sunscreen', 'Homosalate, Octocrylene, Avobenzone, Aqua, Alcohol Denat., Parfum, Benzyl Salicylate', 'chemical, spf 30, water resistant'],
  ['Sheer Fluid SPF 50', 'Petal Lab', 'skin', 'Sunscreen', 'Aqua, Titanium Dioxide, Zinc Oxide, Dimethicone, Glycerin, Phenoxyethanol', 'mineral, spf 50, fluid'],
  // Cleanser
  ['Foaming Face Wash', 'Clearwell', 'skin', 'Cleanser', 'Aqua, Sodium Laureth Sulfate, Cocamidopropyl Betaine, Glycerin, Methylisothiazolinone, Parfum', 'foaming'],
  ['Gentle Milk Cleanser', 'Oak & Oat', 'skin', 'Cleanser', 'Aqua, Glycerin, Cetearyl Alcohol, Avena Sativa Kernel Extract, Sodium Benzoate, Potassium Sorbate', 'cream, sensitive skin, fragrance-free'],
  // Shampoo
  ['Sea Salt Shampoo', 'Saltmarsh', 'hair', 'Shampoo', 'Aqua, Sodium Laureth Sulfate, Cocamidopropyl Betaine, Sodium Chloride, Methylchloroisothiazolinone, Methylisothiazolinone, Parfum', 'volume'],
  ['Scalp Calm Shampoo', 'Oak & Oat', 'hair', 'Shampoo', 'Aqua, Decyl Glucoside, Sodium Cocoyl Isethionate, Glycerin, Avena Sativa Kernel Extract, Sodium Benzoate', 'sensitive scalp, fragrance-free, sulfate-free'],
  ['Clarify Shampoo', 'Bare Theory', 'hair', 'Shampoo', 'Aqua, Sodium Lauroyl Sarcosinate, Coco-Glucoside, Citric Acid, Phenoxyethanol, Parfum', 'clarifying, sulfate-free'],
  // Conditioner
  ['Sea Salt Conditioner', 'Saltmarsh', 'hair', 'Conditioner', 'Aqua, Cetearyl Alcohol, Behentrimonium Chloride, Dimethicone, Methylisothiazolinone, Parfum', 'volume'],
  ['Scalp Calm Conditioner', 'Oak & Oat', 'hair', 'Conditioner', 'Aqua, Cetearyl Alcohol, Behentrimonium Methosulfate, Glycerin, Butyrospermum Parkii Butter, Sodium Benzoate', 'sensitive scalp, fragrance-free'],
  // Body wash
  ['Lavender Body Wash', 'Hush Botanics', 'body', 'Body wash', 'Aqua, Sodium Laureth Sulfate, Cocamidopropyl Betaine, Lavandula Angustifolia Oil, Linalool, Limonene, Parfum, DMDM Hydantoin', 'scented'],
  ['Unscented Body Wash', 'Oak & Oat', 'body', 'Body wash', 'Aqua, Decyl Glucoside, Glycerin, Sodium Lauroyl Lactylate, Sodium Benzoate, Citric Acid', 'fragrance-free, sensitive skin'],
  // Deodorant
  ['Fresh 48h Deodorant', 'Northfern', 'body', 'Deodorant', 'Alcohol Denat., Aqua, Triethyl Citrate, Parfum, Limonene, Linalool', 'spray'],
  ['Mineral Deodorant Stone', 'Saltmarsh', 'body', 'Deodorant', 'Potassium Alum', 'stick, fragrance-free'],
  // Hand cream
  ['Shea Hand Cream', 'Hush Botanics', 'body', 'Hand cream', 'Aqua, Butyrospermum Parkii Butter, Glycerin, Cetearyl Alcohol, Parfum, Phenoxyethanol', 'rich'],
  ['Repair Hand Cream', 'Oak & Oat', 'body', 'Hand cream', 'Aqua, Glycerin, Petrolatum, Avena Sativa Kernel Flour, Dimethicone, Sodium Benzoate', 'rich, fragrance-free'],
  // Household
  ['Spring Laundry Liquid', 'Clearwell', 'home', 'Laundry detergent', 'Aqua, Sodium Laureth Sulfate, Alcohol Ethoxylate, Benzisothiazolinone, Methylisothiazolinone, Parfum, Optical Brightener', 'liquid'],
  ['Free & Clear Laundry Liquid', 'Bare Theory', 'home', 'Laundry detergent', 'Aqua, Sodium Citrate, Alcohol Ethoxylate, Glycerin, Sodium Benzoate, Subtilisin', 'liquid, fragrance-free'],
  ['Lemon Dish Soap', 'Clearwell', 'home', 'Dish soap', 'Aqua, Sodium Laureth Sulfate, Lauramine Oxide, Methylisothiazolinone, Parfum, Limonene', 'scented'],
  ['Plant Dish Soap', 'Bare Theory', 'home', 'Dish soap', 'Aqua, Coco-Glucoside, Lauryl Glucoside, Glycerin, Sodium Benzoate', 'fragrance-free'],
];

export const sampleProducts: Product[] = rows.map(([name, brand, categoryId, kind, ingredients, tags], i) => ({
  id: `sample-${i + 1}`,
  name,
  brand,
  categoryId,
  kind,
  barcode: ean13(i + 1),
  ingredients: ingredients.split(',').map((s) => s.trim()),
  tags: tags.split(',').map((s) => s.trim()),
}));
