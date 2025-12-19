import { db } from "./db";
import { categories, products } from "@shared/schema";

async function seed() {
  console.log("Seeding database...");

  // Check if categories exist
  const existingCategories = await db.select().from(categories);
  if (existingCategories.length > 0) {
    console.log("Database already seeded");
    return;
  }

  // Create categories
  const categoryData = [
    { name: "Украшения", slug: "jewelry", description: "Изысканные украшения для особых моментов" },
    { name: "Подарки", slug: "gifts", description: "Уникальные подарки для любимых" },
    { name: "Романтика", slug: "romantic", description: "Романтические подарки для пар" },
    { name: "Люкс", slug: "luxury", description: "Премиальные товары высшего качества" },
    { name: "Аксессуары", slug: "accessories", description: "Стильные аксессуары" },
    { name: "Цветы", slug: "flowers", description: "Живые цветы и букеты" },
  ];

  const createdCategories = await db.insert(categories).values(categoryData).returning();
  console.log(`Created ${createdCategories.length} categories`);

  // Create sample products
  const defaultStoreId = "default-store";
  const productData = [
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[0].id,
      name: "Золотое кольцо с бриллиантом",
      description: "Элегантное золотое кольцо 585 пробы с натуральным бриллиантом 0.5 карата. Идеальный подарок для помолвки или особого случая.",
      price: "89900",
      compareAtPrice: "120000",
      stock: 5,
      isActive: true,
      isFeatured: true,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[0].id,
      name: "Серебряные серьги с жемчугом",
      description: "Изящные серебряные серьги с натуральным морским жемчугом. Классический дизайн, подходящий для любого образа.",
      price: "12500",
      stock: 15,
      isActive: true,
      isFeatured: true,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[1].id,
      name: "Подарочный набор ароматов",
      description: "Эксклюзивный набор из пяти ароматов от ведущих парфюмерных домов мира. Идеальный подарок для ценителей.",
      price: "35000",
      compareAtPrice: "45000",
      stock: 10,
      isActive: true,
      isFeatured: true,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[2].id,
      name: "Романтический ужин на двоих",
      description: "Сертификат на романтический ужин в лучшем ресторане города. Включает дегустационное меню и бутылку шампанского.",
      price: "25000",
      stock: 20,
      isActive: true,
      isFeatured: true,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[3].id,
      name: "Швейцарские часы Omega",
      description: "Легендарные швейцарские часы Omega Seamaster. Механизм с автоподзаводом, водонепроницаемость 300м.",
      price: "450000",
      stock: 2,
      isActive: true,
      isFeatured: true,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[4].id,
      name: "Кожаная сумка ручной работы",
      description: "Эксклюзивная сумка из итальянской кожи, изготовленная вручную мастерами Флоренции.",
      price: "78000",
      stock: 8,
      isActive: true,
      isFeatured: true,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[5].id,
      name: "Букет из 101 розы",
      description: "Великолепный букет из 101 свежей красной розы. Идеальное признание в любви.",
      price: "15000",
      stock: 50,
      isActive: true,
      isFeatured: true,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[1].id,
      name: "Электронная книга Kindle",
      description: "Amazon Kindle Paperwhite с подсветкой экрана и водонепроницаемым корпусом.",
      price: "18900",
      stock: 25,
      isActive: true,
      isFeatured: false,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[0].id,
      name: "Браслет Pandora",
      description: "Серебряный браслет Pandora с тремя шармами на выбор. Элегантный аксессуар для любого образа.",
      price: "24500",
      stock: 12,
      isActive: true,
      isFeatured: false,
    },
    {
      storeId: defaultStoreId,
      categoryId: createdCategories[2].id,
      name: "Спа-день для двоих",
      description: "Сертификат на посещение премиального спа-центра. Включает массаж, сауну и ужин.",
      price: "32000",
      stock: 15,
      isActive: true,
      isFeatured: false,
    },
  ];

  const createdProducts = await db.insert(products).values(productData).returning();
  console.log(`Created ${createdProducts.length} products`);

  console.log("Seeding complete!");
}

seed().catch(console.error);
