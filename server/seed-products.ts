import { db } from './db';
import { experienceOptions } from '@shared/schema';

const PRODUCTS_DATA = [
  { 
    name: "Шёлковое платье цвета шампанского", 
    category: "dress" as const,
    partnerName: "Maison Couture",
    price: "42500",
    imageUrl: "/assets/stock_images/champagne_color_silk_1d2d9983.jpg",
    description: "Элегантное шёлковое платье для особых случаев",
    requiresSize: true,
  },
  { 
    name: "Букет пионов и роз", 
    category: "flowers" as const,
    partnerName: "Fleur Studio",
    price: "8900",
    imageUrl: "/assets/stock_images/pink_peonies_roses_b_a31c946d.jpg",
    description: "Авторский букет из свежих пионов и роз",
    requiresAddress: true,
  },
  { 
    name: "Серьги с изумрудами", 
    category: "dress" as const,
    partnerName: "Petrov Jewelry",
    price: "35000",
    imageUrl: "/assets/stock_images/emerald_green_gemsto_3340dcab.jpg",
    description: "Изысканные серьги с натуральными изумрудами",
  },
  { 
    name: "Приватный ужин при свечах", 
    category: "restaurant" as const,
    partnerName: "Lucien",
    price: "24500",
    imageUrl: "/assets/stock_images/candlelit_dinner_tab_5bc79eb6.jpg",
    description: "Романтический ужин в приватном кабинете ресторана",
    requiresAddress: false,
  },
  { 
    name: "Кашемировый палантин", 
    category: "dress" as const,
    partnerName: "Ателье «Белое»",
    price: "12800",
    imageUrl: "/assets/stock_images/cashmere_scarf_shawl_f81fffe3.jpg",
    description: "Мягкий кашемировый палантин премиум качества",
    requiresSize: false,
  },
  { 
    name: "Дегустация редких вин", 
    category: "activity" as const,
    partnerName: "Chateau de Vine",
    price: "18500",
    imageUrl: "/assets/stock_images/wine_tasting_red_win_aa7904a7.jpg",
    description: "Эксклюзивная дегустация коллекционных вин",
  },
  { 
    name: "Кольцо с сапфиром", 
    category: "dress" as const,
    partnerName: "Petrov Jewelry",
    price: "48000",
    imageUrl: "/assets/stock_images/blue_sapphire_ring_g_fa18833c.jpg",
    description: "Элегантное кольцо с натуральным сапфиром",
    requiresSize: true,
  },
  { 
    name: "Вечернее платье с открытой спиной", 
    category: "dress" as const,
    partnerName: "Ателье «Noir»",
    price: "29500",
    imageUrl: "/assets/stock_images/woman_black_evening__1793a851.jpg",
    description: "Роскошное вечернее платье для особых мероприятий",
    requiresSize: true,
  },
];

async function seedProducts() {
  console.log('Seeding products (experience options)...');
  
  for (const product of PRODUCTS_DATA) {
    try {
      await db.insert(experienceOptions).values({
        ...product,
        isActive: true,
        isFeatured: true,
      });
      console.log(`  Added: ${product.name}`);
    } catch (error: any) {
      if (error.code === '23505') {
        console.log(`  Skipped (exists): ${product.name}`);
      } else {
        console.error(`  Error adding ${product.name}:`, error.message);
      }
    }
  }
  
  console.log('Products seeding complete!');
}

seedProducts()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
