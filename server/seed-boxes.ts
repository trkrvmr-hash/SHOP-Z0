import { db } from "./db";
import { dateTemplates } from "@shared/schema";

const BOXES = [
  {
    name: "Бокс «Полночный Нуар»",
    description: "Город засыпает, просыпаются тайны. Конверт с приглашением, шифровальная карта, гильза с координатами, духи с ароматом ночного города.",
    basePrice: "19500",
    isFeatured: true,
  },
  {
    name: "Бокс «Великий Гэтсби»",
    description: "Золотой век джаза. Приглашение на пергаменте, шёлковое платье 20-х, золотая полумаска с перьями, жемчуг, винил с джазом.",
    basePrice: "49800",
    isFeatured: true,
  },
  {
    name: "Бокс «Винтажный Париж»",
    description: "Билет в Париж, которого больше нет. Плёночный фотоаппарат, воздушное платье, мини-бинокль, билеты в кинотеатр, любовное письмо.",
    basePrice: "68000",
    isFeatured: true,
  },
  {
    name: "Бокс «Ла-Ла Ленд: Мелодия»",
    description: "Голливудские холмы и джаз. Ноты вашей песни, билет на концерт, звёздная карта, духи «Ночь в Голливуде», платье в стиле Мии.",
    basePrice: "38500",
    isFeatured: true,
  },
  {
    name: "Бокс Премиум «Эпоха Возрождения»",
    description: "Скульптура, кашемировый плед, перо с чернильницей, парфюм «Манускрипт», классика на USB, сонеты Петрарки, позолоченное приглашение.",
    basePrice: "125000",
    isFeatured: true,
  },
];

async function seedBoxes() {
  console.log("Starting to seed boxes (date templates)...");
  
  try {
    const existingBoxes = await db.select().from(dateTemplates);
    if (existingBoxes.length > 0) {
      console.log(`Found ${existingBoxes.length} existing boxes, skipping seeding`);
    } else {
      console.log("Creating boxes...");
      for (const box of BOXES) {
        await db.insert(dateTemplates).values({
          name: box.name,
          description: box.description,
          basePrice: box.basePrice,
          isActive: true,
          isFeatured: box.isFeatured,
        });
        console.log(`  Created box: ${box.name}`);
      }
    }
    
    const finalBoxes = await db.select().from(dateTemplates);
    console.log(`\nSeeding complete! Total boxes: ${finalBoxes.length}`);
    
  } catch (error) {
    console.error("Error seeding boxes:", error);
    throw error;
  }
}

seedBoxes()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
