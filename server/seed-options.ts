import { db } from "./db";
import { experienceOptions } from "@shared/schema";

async function seedOptions() {
  console.log("Seeding experience options...");

  const options = [
    // Dresses
    {
      category: "dress" as const,
      name: "Вечернее платье от дизайнера",
      description: "Эксклюзивное платье ручной работы от известного московского ателье. Размер подбирается автоматически.",
      price: "45000",
      requiresSize: true,
      requiresAddress: true,
      isActive: true,
      isFeatured: true,
      partnerName: "Atelier Moscow",
    },
    {
      category: "dress" as const,
      name: "Коктейльное платье",
      description: "Элегантное коктейльное платье для особого вечера. Идеально для ресторана или театра.",
      price: "28000",
      requiresSize: true,
      requiresAddress: true,
      isActive: true,
      partnerName: "Dress Room",
    },
    // Flowers
    {
      category: "flowers" as const,
      name: "Букет из 101 розы",
      description: "Роскошный букет из свежих роз премиум-класса. Доставка в день свидания.",
      price: "15000",
      requiresAddress: true,
      isActive: true,
      isFeatured: true,
      partnerName: "Цветочный Дом",
    },
    {
      category: "flowers" as const,
      name: "Авторский букет с пионами",
      description: "Уникальная флористическая композиция от ведущего флориста города.",
      price: "12000",
      requiresAddress: true,
      isActive: true,
      partnerName: "Bloom Studio",
    },
    // Restaurant
    {
      category: "restaurant" as const,
      name: "Ужин в ресторане Белый Кролик",
      description: "Дегустационное меню на двоих в одном из лучших ресторанов России. Бронь столика у окна.",
      price: "35000",
      isActive: true,
      isFeatured: true,
      partnerName: "White Rabbit",
    },
    {
      category: "restaurant" as const,
      name: "Романтический ужин с видом на город",
      description: "Приватный ужин на крыше с панорамным видом. Шампанское включено.",
      price: "25000",
      isActive: true,
      partnerName: "Sky Lounge",
    },
    // Activities
    {
      category: "activity" as const,
      name: "Мастер-класс гончарного искусства",
      description: "Романтический мастер-класс для двоих. Создайте что-то особенное вместе.",
      price: "8000",
      isActive: true,
      partnerName: "Керамика Москва",
    },
    {
      category: "activity" as const,
      name: "Прогулка на яхте",
      description: "Часовая прогулка по реке на приватной яхте с шампанским и закусками.",
      price: "45000",
      isActive: true,
      isFeatured: true,
      partnerName: "Moscow Yachts",
    },
    // Transport
    {
      category: "transport" as const,
      name: "Премиум такси на весь вечер",
      description: "Личный водитель на Mercedes S-Class на весь вечер свидания.",
      price: "18000",
      isActive: true,
      partnerName: "Black Car",
    },
    {
      category: "transport" as const,
      name: "Такси домой",
      description: "Безопасная дорога домой после свидания. Комфортный автомобиль бизнес-класса.",
      price: "5000",
      requiresAddress: true,
      isActive: true,
      partnerName: "Comfort Taxi",
    },
    // Cards
    {
      category: "card" as const,
      name: "Персональная открытка",
      description: "Дизайнерская открытка с вашим посланием. Каллиграфия от руки.",
      price: "2500",
      isActive: true,
      partnerName: "Card Studio",
    },
  ];

  await db.insert(experienceOptions).values(options).onConflictDoNothing();
  
  console.log("Seeded", options.length, "experience options");
}

seedOptions()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Error seeding options:", err);
    process.exit(1);
  });
