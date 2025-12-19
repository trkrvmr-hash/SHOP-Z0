import { db } from "./db";
import { scenarioCategories, scenarios } from "@shared/schema";
import { sql } from "drizzle-orm";

const CATEGORIES = [
  { name: "Мини-интриги", slug: "mini-intrigues", displayOrder: 1 },
  { name: "Иммерсивные маршруты", slug: "immersive-routes", displayOrder: 2 },
  { name: "По стопам...", slug: "by-footsteps", displayOrder: 3 },
  { name: "Ночь в стиле...", slug: "night-style", displayOrder: 4 },
  { name: "Национальный колорит", slug: "national-color", displayOrder: 5 },
  { name: "Инвестиция в себя", slug: "self-investment", displayOrder: 6 },
  { name: "Бессмертные артефакты", slug: "immortal-artifacts", displayOrder: 7 },
  { name: "Интрига на века", slug: "eternal-intrigue", displayOrder: 8 },
  { name: "Al Chemia", slug: "al-chemia", displayOrder: 9 },
];

const SCENARIOS = [
  { title: "Рассветный Клад", minPrice: "4900", maxPrice: "6000", description: "Нежное пробуждение, перетекающее в домашнее приключение. Цепочка изящных записок, спрятанных среди утреннего кофе и привычных вещей, ведёт к спрятанному «сокровищу».", categorySlug: "mini-intrigues" },
  { title: "СМС из Лабиринта", minPrice: "5500", maxPrice: "7000", description: "Современный миф в реальном времени. Ваш телефон становится нитью Ариадны. Загадочные сообщения от «Тайного Куратора» ведут от разгадки к разгадке.", categorySlug: "mini-intrigues" },
  { title: "Кассета из Будущего", minPrice: "8900", maxPrice: "12000", description: "Винтажный плеер и плёнка с голосом из ниоткуда. Аудиопослание проведёт героя через серию личных и трогательных открытий.", categorySlug: "mini-intrigues" },
  { title: "Шёпот Мегаполиса", minPrice: "6900", maxPrice: "9000", description: "Ваш город раскрывает секреты. Компактный квест-прогулка по знакомым улицам с конвертами и заданиями.", categorySlug: "mini-intrigues" },
  { title: "Ларцы Откровений", minPrice: "7500", maxPrice: "10000", description: "Ряд изящных коробочек, вложенных одна в другую. В каждой — миниатюрный артефакт и записка с признанием.", categorySlug: "mini-intrigues" },
  
  { title: "Абсолютное Доверие", minPrice: "15000", maxPrice: "22000", description: "Вечер, где один — режиссёр, второй — главный герой, не знающий сценария. Серия запечатанных конвертов ведёт через сюрпризы к идеальному финалу.", categorySlug: "immersive-routes" },
  { title: "Диалог с Городом через Искусство", minPrice: "18000", maxPrice: "25000", description: "Свидание-перформанс, где вы и зрители, и творцы. Маршрут по скрытым арт-объектам с заданиями на совместное творчество.", categorySlug: "immersive-routes" },
  { title: "Палитра Вкусов", minPrice: "22000", maxPrice: "30000", description: "Дегустационный тур, где каждое блюдо — это эмоция и тема для разговора. В каждом месте конверт с вопросом, раскрывающим новую грань диалога.", categorySlug: "immersive-routes" },
  
  { title: "Аристократка и Бродяга", minPrice: "20000", maxPrice: "28000", description: "История любви, стирающей границы. От простой пиццерии до оперного фойе. Контрастный маршрут, игра в «другого».", categorySlug: "by-footsteps" },
  { title: "Нью-Йоркские Грёзы", minPrice: "28000", maxPrice: "38000", description: "Гламурный сериал вашей жизни на одну ночь. Коктейли на крыше, примерка невозможной обуви, ужин в модном месте.", categorySlug: "by-footsteps" },
  { title: "Central Perk для Своих", minPrice: "16000", maxPrice: "22000", description: "Тёплый, уютный вечер в стиле культового ситкома. Кофе в антикафе, настольный футбол, гигантская пицца под одеялом.", categorySlug: "by-footsteps" },
  { title: "Мелодия Наших Сердец", minPrice: "25000", maxPrice: "35000", description: "Свидание-мюзикл для мечтателей. Джаз-клуб, прогулка под саундтрек, спонтанный танец под звёзды.", categorySlug: "by-footsteps" },
  
  { title: "Нуар: Город Грехов и Шёпота", minPrice: "50000", maxPrice: "70000", description: "Вы в главной роли чёрно-белого детектива. Дождь, джаз, таинственная незнакомка, конверты с уликами.", categorySlug: "night-style" },
  { title: "Сицилийский Кодекс", minPrice: "65000", maxPrice: "85000", description: "Вы — почётные гости семьи. Получение «поручения» от дона, доставка через сеть тайных встреч, финальный ужин.", categorySlug: "night-style" },
  { title: "Приглашение в Хогвартс", minPrice: "70000", maxPrice: "95000", description: "Письмо с совой, Распределяющая Шляпа, уроки зельеварения. Поиск крестражей по замку и пир в Большом Зале.", categorySlug: "night-style" },
  { title: "Огненное Фламенко: Historia de Pasión", minPrice: "55000", maxPrice: "75000", description: "Ночь испанской страсти. Урок фламенко, ужин с тапас под гитару, шоу профессиональных танцоров.", categorySlug: "night-style" },
  
  { title: "Париж: Amour Fou", minPrice: "26000", maxPrice: "36000", description: "Вечер безумной парижской любви. Цветы, шарж на Монмартре, луковый суп в бистро и замочек на смотровой площадке.", categorySlug: "national-color" },
  { title: "Италия: La Dolce Vita", minPrice: "27000", maxPrice: "38000", description: "Свидание-праздник жизни. Джелато на площади, поиск котиков в переулках, паста в семейной траттории.", categorySlug: "national-color" },
  
  { title: "Тактильный Релиз", minPrice: "9900", maxPrice: "14000", description: "Коробка с сенсорными триггерами. Ароматическая свеча, кашемировый плед, изысканный чай, аудиоплейлист.", categorySlug: "self-investment" },
  { title: "Шеф на Один Вечер", minPrice: "6500", maxPrice: "9000", description: "Рецепт ресторанного уровня, доставка уникальных ингредиентов и подборка подкастов для фона. Ужин как акт самоуважения.", categorySlug: "self-investment" },
  { title: "Столик для Себя", minPrice: "12000", maxPrice: "18000", description: "Лучший столик в ресторане для диалога с собой. Специальное меню от шефа и карточки для рефлексии.", categorySlug: "self-investment" },
  { title: "Режим Полёта", minPrice: "75000", maxPrice: "100000", description: "День, где за вас решено всё — от утреннего образа со стилистом до вечернего мероприятия. Только поток и удовольствие.", categorySlug: "self-investment" },
  { title: "Аудиодорожка к Себе", minPrice: "14900", maxPrice: "20000", description: "Персональный аудиогид для прогулки. Голос «Невидимого Проводника» ведёт через задания к подарку из вишлиста.", categorySlug: "self-investment" },
  { title: "Автобиография в Черновике", minPrice: "32000", maxPrice: "45000", description: "Книга о вас. Серия глубоких вопросов от психолога и писателя, помогающая оформить историю жизни в арт-объект.", categorySlug: "self-investment" },
  
  { title: "Роман Наших Дней", minPrice: "45000", maxPrice: "60000", description: "Ваша любовь — в твёрдом переплёте. Индивидуально написанная книга, где вы — главные герои.", categorySlug: "immortal-artifacts" },
  { title: "Кино на Двоих", minPrice: "120000", maxPrice: "180000", description: "Короткометражный фильм о вас. Постановочная съёмка или лирическая документалистика с премьерным показом.", categorySlug: "immortal-artifacts" },
  { title: "Саундтрек Нашей Эпохи", minPrice: "35000", maxPrice: "50000", description: "Кураторский музыкальный альбом ваших отношений на виниле. Каждый трек — с аннотацией о вашей истории.", categorySlug: "immortal-artifacts" },
  { title: "Ежегодная Летопись", minPrice: "28000", maxPrice: "40000", description: "Дизайнерская газета с репортажами о вашем годе, интервью друг с другом и кроссвордом из ваших шуток.", categorySlug: "immortal-artifacts" },
  
  { title: "Карта Семейных Летописей", minPrice: "85000", maxPrice: "120000", description: "Старинная карта ведёт героиню по следам рода. Финальная метка — место, где вы создаёте новую фамильную легенду.", categorySlug: "eternal-intrigue" },
  { title: "Кинопремьера «Наше Навсегда»", minPrice: "120000", maxPrice: "180000", description: "Закрытый показ фильма-биографии вашей любви. После титров вы выходите на сцену для главного вопроса.", categorySlug: "eternal-intrigue" },
  { title: "Реликвия из Параллельной Ветви", minPrice: "95000", maxPrice: "140000", description: "Она находит в антикварной лавке предмет, чья история зеркалит вашу. Вы достаёте кольцо-копию реликвии.", categorySlug: "eternal-intrigue" },
  { title: "Билет на Рейс «Вечность»", minPrice: "110000", maxPrice: "160000", description: "Билет на «рейс в Будущее» ведёт через аудиовоспоминания к VIP-залу, где вы предлагаете путешествие длиною в жизнь.", categorySlug: "eternal-intrigue" },
  { title: "Двенадцать Посланий Анонима", minPrice: "75000", maxPrice: "110000", description: "12 дней анонимных даров с загадками. В Сочельник последняя подсказка ведёт к месту, где вы раскрываете себя.", categorySlug: "eternal-intrigue" },
  { title: "Ваш Личный Сюжет", minPrice: "150000", maxPrice: "250000", description: "Станьте героями собственной истории. Детектив, фэнтези или научная фантастика — ваш мир, ваши правила.", categorySlug: "eternal-intrigue" },
  
  { title: "Полночь в саду", minPrice: "25000", maxPrice: "35000", description: "Алхимия ночи и природы. Таинственная прогулка по ночному саду с элементами мистического квеста.", categorySlug: "al-chemia" },
];

async function seedScenarios() {
  console.log("Starting to seed scenarios and categories...");
  
  try {
    const existingCategories = await db.select().from(scenarioCategories);
    if (existingCategories.length > 0) {
      console.log(`Found ${existingCategories.length} existing categories, skipping category seeding`);
    } else {
      console.log("Creating categories...");
      for (const cat of CATEGORIES) {
        await db.insert(scenarioCategories).values({
          name: cat.name,
          slug: cat.slug,
          displayOrder: cat.displayOrder,
          isActive: true,
        });
        console.log(`  Created category: ${cat.name}`);
      }
    }
    
    const allCategories = await db.select().from(scenarioCategories);
    const categoryMap = new Map(allCategories.map(c => [c.slug, c.id]));
    
    const existingScenarios = await db.select().from(scenarios);
    if (existingScenarios.length > 0) {
      console.log(`Found ${existingScenarios.length} existing scenarios, skipping scenario seeding`);
    } else {
      console.log("Creating scenarios...");
      for (const scenario of SCENARIOS) {
        const categoryId = categoryMap.get(scenario.categorySlug);
        if (!categoryId) {
          console.log(`  Skipping ${scenario.title}: category not found`);
          continue;
        }
        
        await db.insert(scenarios).values({
          name: scenario.title,
          description: scenario.description,
          minPrice: scenario.minPrice,
          maxPrice: scenario.maxPrice,
          categoryId: categoryId,
          isAvailable: true,
        });
        console.log(`  Created scenario: ${scenario.title}`);
      }
    }
    
    const finalScenarios = await db.select().from(scenarios);
    console.log(`\nSeeding complete! Total scenarios: ${finalScenarios.length}`);
    
  } catch (error) {
    console.error("Error seeding scenarios:", error);
    throw error;
  }
}

seedScenarios()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
