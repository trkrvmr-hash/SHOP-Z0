import { db } from './db';
import { partners } from '@shared/schema';

const PARTNERS_DATA = [
  { 
    name: "Ателье «Белое»", 
    description: "Винтажные кружева и индивидуальный крой", 
    logoUrl: "/assets/generated_images/atelier_beloe_luxury_logo.png",
    websiteUrl: "",
    category: "fashion"
  },
  { 
    name: "Ресторан «Lucien»", 
    description: "Авторская французская кухня и приватные кабинеты", 
    logoUrl: "/assets/generated_images/restaurant_lucien_logo.png",
    websiteUrl: "",
    category: "restaurant"
  },
  { 
    name: "Fleur Studio", 
    description: "Авторская флористика и живые инсталляции", 
    logoUrl: "/assets/generated_images/fleur_studio_florist_logo.png",
    websiteUrl: "",
    category: "floristry"
  },
  { 
    name: "Maison Couture", 
    description: "Вечерние платья от кутюрье", 
    logoUrl: "/assets/generated_images/maison_couture_fashion_logo.png",
    websiteUrl: "",
    category: "fashion"
  },
  { 
    name: "Petrov Jewelry", 
    description: "Ювелирные украшения ручной работы", 
    logoUrl: "/assets/generated_images/petrov_jewelry_brand_logo.png",
    websiteUrl: "",
    category: "jewelry"
  },
  { 
    name: "Chateau de Vine", 
    description: "Винный погреб и дегустации", 
    logoUrl: "/assets/generated_images/chateau_de_vine_winery_logo.png",
    websiteUrl: "",
    category: "wine"
  },
  { 
    name: "Aurora Spa", 
    description: "СПА-ритуалы и уход премиум-класса", 
    logoUrl: "/assets/generated_images/aurora_spa_wellness_logo.png",
    websiteUrl: "",
    category: "spa"
  },
  { 
    name: "Royal Transport", 
    description: "Приватные трансферы на автомобилях люкс-класса", 
    logoUrl: "/assets/generated_images/royal_transport_vip_logo.png",
    websiteUrl: "",
    category: "transport"
  },
];

async function seedPartners() {
  console.log('Seeding partners...');
  
  for (const partner of PARTNERS_DATA) {
    try {
      await db.insert(partners).values(partner);
      console.log(`  Added: ${partner.name}`);
    } catch (error: any) {
      if (error.code === '23505') {
        console.log(`  Skipped (exists): ${partner.name}`);
      } else {
        console.error(`  Error adding ${partner.name}:`, error.message);
      }
    }
  }
  
  console.log('Partners seeding complete!');
}

seedPartners()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
