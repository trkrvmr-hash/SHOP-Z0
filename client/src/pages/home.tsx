import { useState, useEffect, useRef } from "react";
import { useLocation, useRoute } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Heart, Gift, Shield, Sparkles, Lock, Star, Key, BookOpen, Users, MessageCircle, Mail, ChevronRight, ChevronLeft, HelpCircle, MoveHorizontal, Award, Clock, MapPin, Flower2, Camera, Cake, X, Menu, Phone, Check, Plus, Minus } from "lucide-react";
import { SiTelegram } from "react-icons/si";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { NotificationBell } from "@/components/notification-bell";
import { CartIcon } from "@/components/cart-icon";
import { RegistrationForm } from "@/components/registration-form";
import type { UserProfile, WishlistItem, Scenario, ScenarioCategory, DateTemplate } from "@shared/schema";

import imgSilkDress from "@assets/stock_images/champagne_color_silk_1d2d9983.jpg";
import imgFlowers from "@assets/stock_images/pink_peonies_roses_b_a31c946d.jpg";
import imgEmeraldEarrings from "@assets/stock_images/emerald_green_gemsto_3340dcab.jpg";
import imgDinner from "@assets/stock_images/candlelit_dinner_tab_5bc79eb6.jpg";
import imgCashmere from "@assets/stock_images/cashmere_scarf_shawl_f81fffe3.jpg";
import imgWine from "@assets/stock_images/wine_tasting_red_win_aa7904a7.jpg";
import imgSapphireRing from "@assets/stock_images/blue_sapphire_ring_g_fa18833c.jpg";
import imgEveningGown from "@assets/stock_images/woman_black_evening__1793a851.jpg";

import logoAtelierBeloe from "@assets/generated_images/atelier_beloe_luxury_logo.png";
import logoLucien from "@assets/generated_images/restaurant_lucien_logo.png";
import logoFleurStudio from "@assets/generated_images/fleur_studio_florist_logo.png";
import logoMaisonCouture from "@assets/generated_images/maison_couture_fashion_logo.png";
import logoPetrovJewelry from "@assets/generated_images/petrov_jewelry_brand_logo.png";
import logoChateauDeVine from "@assets/generated_images/chateau_de_vine_winery_logo.png";
import logoAuroraSpa from "@assets/generated_images/aurora_spa_wellness_logo.png";
import logoRoyalTransport from "@assets/generated_images/royal_transport_vip_logo.png";

type TabMode = "center" | "organize" | "wishes";

const PARTNER_BRANDS = [
  { id: "atelier-white", name: "Ателье «Белое»", description: "Винтажные кружева и индивидуальный крой", logo: logoAtelierBeloe },
  { id: "lucien", name: "Ресторан «Lucien»", description: "Авторская французская кухня и приватные кабинеты", logo: logoLucien },
  { id: "fleur-studio", name: "Fleur Studio", description: "Авторская флористика и живые инсталляции", logo: logoFleurStudio },
  { id: "maison-couture", name: "Maison Couture", description: "Вечерние платья от кутюрье", logo: logoMaisonCouture },
  { id: "petrov-jewelry", name: "Petrov Jewelry", description: "Ювелирные украшения ручной работы", logo: logoPetrovJewelry },
  { id: "chateau", name: "Chateau de Vine", description: "Винный погреб и дегустации", logo: logoChateauDeVine },
  { id: "aurora-spa", name: "Aurora Spa", description: "СПА-ритуалы и уход премиум-класса", logo: logoAuroraSpa },
  { id: "royal-transport", name: "Royal Transport", description: "Приватные трансферы на автомобилях люкс-класса", logo: logoRoyalTransport },
];

const INSPIRATION_ITEMS = [
  { id: "1", title: "Шёлковое платье цвета шампанского", brand: "Maison Couture", height: 320, image: imgSilkDress, price: 42500 },
  { id: "2", title: "Букет пионов и роз", brand: "Fleur Studio", height: 240, image: imgFlowers, price: 8900 },
  { id: "3", title: "Серьги с изумрудами", brand: "Petrov Jewelry", height: 280, image: imgEmeraldEarrings, price: 35000 },
  { id: "4", title: "Приватный ужин при свечах", brand: "Lucien", height: 350, image: imgDinner, price: 24500 },
  { id: "5", title: "Кашемировый палантин", brand: "Ателье «Белое»", height: 200, image: imgCashmere, price: 12800 },
  { id: "6", title: "Дегустация редких вин", brand: "Chateau de Vine", height: 260, image: imgWine, price: 18500 },
  { id: "7", title: "Кольцо с сапфиром", brand: "Petrov Jewelry", height: 220, image: imgSapphireRing, price: 48000 },
  { id: "8", title: "Вечернее платье с открытой спиной", brand: "Ателье «Noir»", height: 340, image: imgEveningGown, price: 29500 },
];

const STORY_CARDS = [
  // Мини-интриги
  { 
    id: "sunrise-treasure", 
    title: "Рассветный Клад", 
    price: "от 4 900",
    description: "Нежное пробуждение, перетекающее в домашнее приключение. Цепочка изящных записок, спрятанных среди утреннего кофе и привычных вещей, ведёт к спрятанному «сокровищу».",
    mood: "Мини-интриги",
    gradient: "from-amber-800/80 to-orange-900/80"
  },
  { 
    id: "sms-labyrinth", 
    title: "СМС из Лабиринта", 
    price: "от 5 500",
    description: "Современный миф в реальном времени. Ваш телефон становится нитью Ариадны. Загадочные сообщения от «Тайного Куратора» ведут от разгадки к разгадке.",
    mood: "Мини-интриги",
    gradient: "from-cyan-900/80 to-blue-900/80"
  },
  { 
    id: "future-cassette", 
    title: "Кассета из Будущего", 
    price: "от 8 900",
    description: "Винтажный плеер и плёнка с голосом из ниоткуда. Аудиопослание проведёт героя через серию личных и трогательных открытий.",
    mood: "Мини-интриги",
    gradient: "from-violet-900/80 to-purple-900/80"
  },
  { 
    id: "city-whisper", 
    title: "Шёпот Мегаполиса", 
    price: "от 6 900",
    description: "Ваш город раскрывает секреты. Компактный квест-прогулка по знакомым улицам с конвертами и заданиями.",
    mood: "Мини-интриги",
    gradient: "from-slate-800/80 to-zinc-900/80"
  },
  { 
    id: "revelation-boxes", 
    title: "Ларцы Откровений", 
    price: "от 7 500",
    description: "Ряд изящных коробочек, вложенных одна в другую. В каждой — миниатюрный артефакт и записка с признанием.",
    mood: "Мини-интриги",
    gradient: "from-rose-900/80 to-pink-900/80"
  },
  // Иммерсивные маршруты
  { 
    id: "absolute-trust", 
    title: "Абсолютное Доверие", 
    price: "от 15 000",
    description: "Вечер, где один — режиссёр, второй — главный герой, не знающий сценария. Серия запечатанных конвертов ведёт через сюрпризы к идеальному финалу.",
    mood: "Иммерсивные маршруты",
    gradient: "from-slate-900/80 to-gray-900/80"
  },
  { 
    id: "art-dialogue", 
    title: "Диалог с Городом через Искусство", 
    price: "от 18 000",
    description: "Свидание-перформанс, где вы и зрители, и творцы. Маршрут по скрытым арт-объектам с заданиями на совместное творчество.",
    mood: "Иммерсивные маршруты",
    gradient: "from-emerald-900/80 to-teal-900/80"
  },
  { 
    id: "taste-palette", 
    title: "Палитра Вкусов", 
    price: "от 22 000",
    description: "Дегустационный тур, где каждое блюдо — это эмоция и тема для разговора. В каждом месте конверт с вопросом, раскрывающим новую грань диалога.",
    mood: "Иммерсивные маршруты",
    gradient: "from-rose-900/80 to-pink-900/80"
  },
  // По стопам...
  { 
    id: "lady-and-tramp", 
    title: "Аристократка и Бродяга", 
    price: "от 20 000",
    description: "История любви, стирающей границы. От простой пиццерии до оперного фойе. Контрастный маршрут, игра в «другого».",
    mood: "По стопам...",
    gradient: "from-red-900/80 to-rose-900/80"
  },
  { 
    id: "ny-dreams", 
    title: "Нью-Йоркские Грёзы", 
    price: "от 28 000",
    description: "Гламурный сериал вашей жизни на одну ночь. Коктейли на крыше, примерка невозможной обуви, ужин в модном месте.",
    mood: "По стопам...",
    gradient: "from-sky-900/80 to-blue-900/80"
  },
  { 
    id: "central-perk", 
    title: "Central Perk для Своих", 
    price: "от 16 000",
    description: "Тёплый, уютный вечер в стиле культового ситкома. Кофе в антикафе, настольный футбол, гигантская пицца под одеялом.",
    mood: "По стопам...",
    gradient: "from-orange-900/80 to-amber-900/80"
  },
  { 
    id: "lalaland", 
    title: "Мелодия Наших Сердец", 
    price: "от 25 000",
    description: "Свидание-мюзикл для мечтателей. Джаз-клуб, прогулка под саундтрек, спонтанный танец под звёзды.",
    mood: "По стопам...",
    gradient: "from-purple-900/80 to-indigo-900/80"
  },
  // Ночь в стиле...
  { 
    id: "noir-city", 
    title: "Нуар: Город Грехов и Шёпота", 
    price: "от 50 000",
    description: "Вы в главной роли чёрно-белого детектива. Дождь, джаз, таинственная незнакомка, конверты с уликами.",
    mood: "Ночь в стиле...",
    gradient: "from-gray-900/80 to-slate-900/80"
  },
  { 
    id: "sicilian-code", 
    title: "Сицилийский Кодекс", 
    price: "от 65 000",
    description: "Вы — почётные гости семьи. Получение «поручения» от дона, доставка через сеть тайных встреч, финальный ужин.",
    mood: "Ночь в стиле...",
    gradient: "from-stone-900/80 to-neutral-900/80"
  },
  { 
    id: "hogwarts", 
    title: "Приглашение в Хогвартс", 
    price: "от 70 000",
    description: "Письмо с совой, Распределяющая Шляпа, уроки зельеварения. Поиск крестражей по замку и пир в Большом Зале.",
    mood: "Ночь в стиле...",
    gradient: "from-violet-900/80 to-purple-900/80"
  },
  { 
    id: "flamenco", 
    title: "Огненное Фламенко: Historia de Pasión", 
    price: "от 55 000",
    description: "Ночь испанской страсти. Урок фламенко, ужин с тапас под гитару, шоу профессиональных танцоров.",
    mood: "Ночь в стиле...",
    gradient: "from-red-900/80 to-orange-900/80"
  },
  // Национальный колорит
  { 
    id: "paris-amour", 
    title: "Париж: Amour Fou", 
    price: "от 26 000",
    description: "Вечер безумной парижской любви. Цветы, шарж на Монмартре, луковый суп в бистро и замочек на смотровой площадке.",
    mood: "Национальный колорит",
    gradient: "from-rose-900/80 to-pink-900/80"
  },
  { 
    id: "italy-dolce-vita", 
    title: "Италия: La Dolce Vita", 
    price: "от 27 000",
    description: "Свидание-праздник жизни. Джелато на площади, поиск котиков в переулках, паста в семейной траттории.",
    mood: "Национальный колорит",
    gradient: "from-green-900/80 to-emerald-900/80"
  },
  // Инвестиция в себя
  { 
    id: "tactile-release", 
    title: "Тактильный Релиз", 
    price: "от 9 900",
    description: "Коробка с сенсорными триггерами. Ароматическая свеча, кашемировый плед, изысканный чай, аудиоплейлист.",
    mood: "Инвестиция в себя",
    gradient: "from-rose-900/80 to-pink-900/80"
  },
  { 
    id: "chef-for-one", 
    title: "Шеф на Один Вечер", 
    price: "от 6 500",
    description: "Рецепт ресторанного уровня, доставка уникальных ингредиентов и подборка подкастов для фона. Ужин как акт самоуважения.",
    mood: "Инвестиция в себя",
    gradient: "from-orange-900/80 to-amber-900/80"
  },
  { 
    id: "table-for-one", 
    title: "Столик для Себя", 
    price: "от 12 000",
    description: "Лучший столик в ресторане для диалога с собой. Специальное меню от шефа и карточки для рефлексии.",
    mood: "Инвестиция в себя",
    gradient: "from-teal-900/80 to-cyan-900/80"
  },
  { 
    id: "flight-mode", 
    title: "Режим Полёта", 
    price: "от 75 000",
    description: "День, где за вас решено всё — от утреннего образа со стилистом до вечернего мероприятия. Только поток и удовольствие.",
    mood: "Инвестиция в себя",
    gradient: "from-sky-900/80 to-blue-900/80"
  },
  { 
    id: "audio-self", 
    title: "Аудиодорожка к Себе", 
    price: "от 14 900",
    description: "Персональный аудиогид для прогулки. Голос «Невидимого Проводника» ведёт через задания к подарку из вишлиста.",
    mood: "Инвестиция в себя",
    gradient: "from-violet-900/80 to-purple-900/80"
  },
  { 
    id: "autobiography", 
    title: "Автобиография в Черновике", 
    price: "от 32 000",
    description: "Книга о вас. Серия глубоких вопросов от психолога и писателя, помогающая оформить историю жизни в арт-объект.",
    mood: "Инвестиция в себя",
    gradient: "from-emerald-900/80 to-green-900/80"
  },
  // Бессмертные артефакты
  { 
    id: "our-novel", 
    title: "Роман Наших Дней", 
    price: "от 45 000",
    description: "Ваша любовь — в твёрдом переплёте. Индивидуально написанная книга, где вы — главные герои.",
    mood: "Бессмертные артефакты",
    gradient: "from-amber-900/80 to-yellow-900/80"
  },
  { 
    id: "movie-for-two", 
    title: "Кино на Двоих", 
    price: "от 120 000",
    description: "Короткометражный фильм о вас. Постановочная съёмка или лирическая документалистика с премьерным показом.",
    mood: "Бессмертные артефакты",
    gradient: "from-slate-900/80 to-zinc-900/80"
  },
  { 
    id: "soundtrack", 
    title: "Саундтрек Нашей Эпохи", 
    price: "от 35 000",
    description: "Кураторский музыкальный альбом ваших отношений на виниле. Каждый трек — с аннотацией о вашей истории.",
    mood: "Бессмертные артефакты",
    gradient: "from-violet-900/80 to-purple-900/80"
  },
  { 
    id: "annual-chronicle", 
    title: "Ежегодная Летопись", 
    price: "от 28 000",
    description: "Дизайнерская газета с репортажами о вашем годе, интервью друг с другом и кроссвордом из ваших шуток.",
    mood: "Бессмертные артефакты",
    gradient: "from-stone-900/80 to-neutral-900/80"
  },
  // Интрига на века
  { 
    id: "family-chronicles", 
    title: "Карта Семейных Летописей", 
    price: "от 85 000",
    description: "Старинная карта ведёт героиню по следам рода. Финальная метка — место, где вы создаёте новую фамильную легенду.",
    mood: "Интрига на века",
    gradient: "from-amber-900/80 to-yellow-900/80"
  },
  { 
    id: "movie-premiere", 
    title: "Кинопремьера «Наше Навсегда»", 
    price: "от 120 000",
    description: "Закрытый показ фильма-биографии вашей любви. После титров вы выходите на сцену для главного вопроса.",
    mood: "Интрига на века",
    gradient: "from-slate-900/80 to-zinc-900/80"
  },
  { 
    id: "parallel-relic", 
    title: "Реликвия из Параллельной Ветви", 
    price: "от 95 000",
    description: "Она находит в антикварной лавке предмет, чья история зеркалит вашу. Вы достаёте кольцо-копию реликвии.",
    mood: "Интрига на века",
    gradient: "from-violet-900/80 to-purple-900/80"
  },
  { 
    id: "eternity-flight", 
    title: "Билет на Рейс «Вечность»", 
    price: "от 110 000",
    description: "Билет на «рейс в Будущее» ведёт через аудиовоспоминания к VIP-залу, где вы предлагаете путешествие длиною в жизнь.",
    mood: "Интрига на века",
    gradient: "from-sky-900/80 to-blue-900/80"
  },
  { 
    id: "twelve-messages", 
    title: "Двенадцать Посланий Анонима", 
    price: "от 75 000",
    description: "12 дней анонимных даров с загадками. В Сочельник последняя подсказка ведёт к месту, где вы раскрываете себя.",
    mood: "Интрига на века",
    gradient: "from-red-900/80 to-rose-900/80"
  },
  { 
    id: "custom-scenario", 
    title: "Ваш Личный Сюжет", 
    price: "от 150 000",
    description: "Станьте героями собственной истории. Детектив, фэнтези или научная фантастика — ваш мир, ваши правила.",
    mood: "Интрига на века",
    gradient: "from-emerald-900/80 to-teal-900/80"
  },
  // Al Chemia (placeholder)
  { 
    id: "midnight", 
    title: "Полночь в саду", 
    price: "от 25 000", 
    mood: "Al Chemia",
    gradient: "from-indigo-900/80 to-purple-900/80"
  },
];

const MOOD_FILTERS = ["Все", "Мини-интриги", "Иммерсивные маршруты", "По стопам...", "Национальный колорит", "Ночь в стиле...", "Бессмертные артефакты", "Инвестиция в себя", "Интрига на века", "Al Chemia"];

const READY_SOLUTIONS = [
  {
    id: "midnight-noir",
    title: "Бокс «Полночный Нуар»",
    description: "Город засыпает, просыпаются тайны. Конверт с приглашением, шифровальная карта, гильза с координатами, духи с ароматом ночного города.",
    price: 19500,
    image: "/api/placeholder/280/200"
  },
  {
    id: "great-gatsby",
    title: "Бокс «Великий Гэтсби»",
    description: "Золотой век джаза. Приглашение на пергаменте, шёлковое платье 20-х, золотая полумаска с перьями, жемчуг, винил с джазом.",
    price: 49800,
    image: "/api/placeholder/280/200"
  },
  {
    id: "vintage-paris",
    title: "Бокс «Винтажный Париж»",
    description: "Билет в Париж, которого больше нет. Плёночный фотоаппарат, воздушное платье, мини-бинокль, билеты в кинотеатр, любовное письмо.",
    price: 68000,
    image: "/api/placeholder/280/200"
  },
  {
    id: "la-la-land",
    title: "Бокс «Ла-Ла Ленд: Мелодия»",
    description: "Голливудские холмы и джаз. Ноты вашей песни, билет на концерт, звёздная карта, духи «Ночь в Голливуде», платье в стиле Мии.",
    price: 38500,
    image: "/api/placeholder/280/200"
  },
  {
    id: "renaissance",
    title: "Бокс Премиум «Эпоха Возрождения»",
    description: "Скульптура, кашемировый плед, перо с чернильницей, парфюм «Манускрипт», классика на USB, сонеты Петрарки, позолоченное приглашение.",
    price: 125000,
    image: "/api/placeholder/280/200"
  }
];

const LOCATION_OPTIONS = [
  { value: "restaurant", label: "Ресторан" },
  { value: "theater", label: "Театр / Концерт" },
  { value: "special", label: "Спец-мероприятие" },
  { value: "surprise", label: "Сюрприз (адрес скрыт)" }
];

const DRESS_STYLES = [
  { value: "evening", label: "Вечернее" },
  { value: "cocktail", label: "Коктейльное" },
  { value: "romantic", label: "Романтичное" },
  { value: "minimal", label: "Современный минимализм" }
];

const INVITE_FORMATS = [
  { value: "classic", label: "Классическая открытка" },
  { value: "envelope", label: "Открытка в конверте" },
  { value: "vinyl", label: "Виниловая запись" },
  { value: "cassette", label: "Кассета-послание" },
  { value: "digital", label: "Электронное (SMS/Email)" }
];

const EXTRAS = [
  { value: "flowers", label: "Цветы", price: 8500 },
  { value: "dessert", label: "Фирменный десерт", price: 4500 },
  { value: "photo", label: "Фотосет на месте", price: 15000 },
  { value: "perfume", label: "Парфюмерный сэмплер", price: 6500 },
  { value: "book", label: "Книга-настроение", price: 3500 },
  { value: "capsule", label: "Капсула времени", price: 12000 }
];

const PARTNER_ORGANIZATIONS: Record<string, { value: string; label: string }[]> = {
  restaurant: [
    { value: "lucien", label: "Ресторан «Lucien»" },
    { value: "chateau", label: "Chateau de Vine" },
    { value: "garden-terrace", label: "Garden Terrace" },
    { value: "grand-hotel", label: "Grand Hotel Palace" }
  ],
  theater: [
    { value: "opera-house", label: "Opera House" },
    { value: "bolshoi", label: "Большой театр" },
    { value: "mariinsky", label: "Мариинский театр" },
    { value: "philharmonic", label: "Филармония" }
  ],
  special: [
    { value: "aurora-spa", label: "Aurora Spa" },
    { value: "yacht-club", label: "Yacht Club" },
    { value: "art-gallery", label: "Галерея современного искусства" },
    { value: "wine-cellar", label: "Винный погреб" }
  ],
  surprise: []
};

const TRANSFER_OPTIONS = [
  { value: "economy", label: "Эконом", price: 0 },
  { value: "business", label: "Бизнес-класс", price: 3500 },
  { value: "premium", label: "Премиум", price: 8000 },
  { value: "self", label: "Самостоятельно", price: 0 }
];

const DELIVERY_OPTIONS = [
  { value: "standard", label: "Стандартная доставка", description: "Доставка в выбранный день с 10:00 до 18:00.", price: 0 },
  { value: "exact", label: "Доставка к точному времени", description: "Курьер прибудет в указанный вами 30-минутный интервал (например, 18:00–18:30).", price: 2500 },
  { value: "premium", label: "Премиум-доставка", description: "Доставку осуществляет наш стилизованный посланник (не обычный курьер) с краткой речью от вашего имени.", price: 7500 }
];

export default function Home() {
  const [location, setLocation] = useLocation();
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<TabMode>("center");
  const [selectedMood, setSelectedMood] = useState("Все");
  const [likedItems, setLikedItems] = useState<Set<string>>(new Set());
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSignatureBoxModal, setShowSignatureBoxModal] = useState(false);
  const [showChoiceModal, setShowChoiceModal] = useState(false);
  const [showConstructorModal, setShowConstructorModal] = useState(false);
  const [showAlChemiaModal, setShowAlChemiaModal] = useState(false);
  const [showPhilosophyModal, setShowPhilosophyModal] = useState(false);
  const [showStoriesModal, setShowStoriesModal] = useState(false);
  const [showPartnersModal, setShowPartnersModal] = useState(false);
  const [showPartnerConditionsModal, setShowPartnerConditionsModal] = useState(false);
  const [showPartnerFormModal, setShowPartnerFormModal] = useState(false);
  const [partnerFormData, setPartnerFormData] = useState({
    brandName: "",
    contactName: "",
    phone: "",
    email: "",
    direction: "",
    approach: "",
    website: "",
    specialConditions: "",
    confidentiality: "",
    agreedToTerms: false
  });
  const [partnerFormSubmitted, setPartnerFormSubmitted] = useState(false);
  const [alChemiaEmail, setAlChemiaEmail] = useState("");
  const [alChemiaAgeConfirm, setAlChemiaAgeConfirm] = useState(false);
  const [alChemiaSubmitted, setAlChemiaSubmitted] = useState(false);
  const [showSolutionsModal, setShowSolutionsModal] = useState(false);
  const [showContactsModal, setShowContactsModal] = useState(false);
  const [hoveredBrand, setHoveredBrand] = useState<string | null>(null);
  const [selectedStory, setSelectedStory] = useState<typeof STORY_CARDS[0] | null>(null);
  const [selectedStoryForWishlist, setSelectedStoryForWishlist] = useState<typeof STORY_CARDS[0] | null>(null);
  const [selectedInspiration, setSelectedInspiration] = useState<typeof INSPIRATION_ITEMS[0] | null>(null);
  const [isAddingInspirationToCart, setIsAddingInspirationToCart] = useState(false);
  const [itemQuantities, setItemQuantities] = useState<Record<string, number>>({});
  
  // Builder form state
  const [builderLocation, setBuilderLocation] = useState("");
  const [builderLocationPartner, setBuilderLocationPartner] = useState("");
  const [builderDressStyle, setBuilderDressStyle] = useState("");
  const [builderInviteFormat, setBuilderInviteFormat] = useState("");
  const [builderInviteText, setBuilderInviteText] = useState("");
  const [builderExtras, setBuilderExtras] = useState<string[]>([]);
  const [builderTransfer, setBuilderTransfer] = useState("");
  const [builderDelivery, setBuilderDelivery] = useState("");
  const [builderPrice, setBuilderPrice] = useState<number | null>(null);
  const [selectedSolution, setSelectedSolution] = useState<string | null>(null);
  
  // Ref for horizontal scroll with arrows
  const storyCardsRef = useRef<HTMLDivElement>(null);
  const solutionsRef = useRef<HTMLDivElement>(null);
  
  // Arrow scroll function
  const scrollByArrow = (ref: React.RefObject<HTMLDivElement>, direction: 'left' | 'right') => {
    if (ref.current) {
      const scrollAmount = 300;
      ref.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth'
      });
    }
  };
  
  const handleWheelScroll = (e: React.WheelEvent<HTMLDivElement>, ref: React.RefObject<HTMLDivElement>) => {
    if (ref.current) {
      e.preventDefault();
      ref.current.scrollLeft += e.deltaY;
    }
  };
  
  // Check if can proceed to payment
  const isConstructorComplete = builderLocation && builderDressStyle && builderInviteFormat;
  const canProceedToPayment = isConstructorComplete || selectedSolution !== null;

  // Check for deep link routes
  const [isOrganizeRoute] = useRoute("/organize");
  const [isWishlistRoute] = useRoute("/wishlist");

  // Initialize tab from URL or localStorage
  useEffect(() => {
    if (isOrganizeRoute) {
      setActiveTab("organize");
    } else if (isWishlistRoute) {
      setActiveTab("wishes");
    } else {
      const savedTab = localStorage.getItem("aethel_mode") as TabMode | null;
      if (savedTab && (savedTab === "organize" || savedTab === "wishes")) {
        setActiveTab(savedTab);
      }
    }
  }, [isOrganizeRoute, isWishlistRoute]);

  // Save tab to localStorage and sync URL when changed
  const handleTabChange = (newTab: TabMode) => {
    if (newTab === activeTab) return;
    
    setActiveTab(newTab);
    if (newTab !== "center") {
      localStorage.setItem("aethel_mode", newTab);
      const targetRoute = newTab === "organize" ? "/organize" : "/wishlist";
      if (location !== targetRoute) {
        setLocation(targetRoute);
      }
    } else {
      if (location !== "/") {
        setLocation("/");
      }
    }
  };
  
  const { data: userProfile } = useQuery<UserProfile>({
    queryKey: ["/api/user-profile"],
    enabled: isAuthenticated,
  });

  const { data: wishlist = [] } = useQuery<WishlistItem[]>({
    queryKey: ["/api/wishlist"],
    enabled: isAuthenticated,
  });

  // Fetch scenarios and categories from API (public endpoints)
  const { data: scenariosData = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/scenarios"],
  });

  const { data: categoriesData = [] } = useQuery<ScenarioCategory[]>({
    queryKey: ["/api/scenario-categories"],
  });

  // Fetch date templates (boxes) from API
  const { data: dateTemplatesData = [] } = useQuery<DateTemplate[]>({
    queryKey: ["/api/date-templates"],
  });

  // Transform date templates to ready solutions format
  const dynamicReadySolutions = dateTemplatesData
    .filter(t => t.isActive)
    .map(template => ({
      id: template.id,
      title: `Бокс «${template.name}»`,
      description: template.description || "",
      price: parseFloat(template.basePrice) || 0,
      image: template.imageUrl || "/api/placeholder/280/200",
      includedItems: template.includedItems,
    }));

  // Use dynamic data if available, fallback to static READY_SOLUTIONS
  const readySolutions = dynamicReadySolutions.length > 0 ? dynamicReadySolutions : READY_SOLUTIONS;

  // Transform scenarios to match STORY_CARDS format (include temporarily unavailable)
  const dynamicStoryCards = scenariosData
    .filter(s => s.isActive)
    .map(scenario => {
      const category = categoriesData.find(c => c.id === scenario.categoryId);
      const gradients = [
        "from-amber-800/80 to-orange-900/80",
        "from-cyan-900/80 to-blue-900/80",
        "from-violet-900/80 to-purple-900/80",
        "from-slate-800/80 to-zinc-900/80",
        "from-rose-900/80 to-pink-900/80",
        "from-emerald-900/80 to-teal-900/80",
        "from-sky-900/80 to-blue-900/80",
        "from-red-900/80 to-rose-900/80",
        "from-purple-900/80 to-indigo-900/80",
      ];
      const gradientIndex = scenario.name.length % gradients.length;
      return {
        id: scenario.id,
        title: scenario.name,
        price: scenario.minPrice ? `от ${parseInt(scenario.minPrice).toLocaleString("ru-RU")}` : "По запросу",
        description: scenario.description || "",
        mood: category?.name || "Без категории",
        gradient: gradients[gradientIndex],
        imageUrl: scenario.imageUrl,
        includedOptions: scenario.includedOptions,
        isTemporarilyUnavailable: scenario.isTemporarilyUnavailable || false,
      };
    });

  // Use dynamic data if available, fallback to static
  const storyCards = dynamicStoryCards.length > 0 ? dynamicStoryCards : STORY_CARDS;
  
  // Generate dynamic mood filters from categories API
  const dynamicMoodFilters = categoriesData.length > 0 
    ? ["Все", ...categoriesData.filter(c => c.isActive).sort((a, b) => a.displayOrder - b.displayOrder).map(c => c.name)]
    : MOOD_FILTERS;
  
  const isProfileComplete = userProfile?.profileCompleted;
  
  // Add story to cart mutation
  const addStoryToCartMutation = useMutation({
    mutationFn: async (story: typeof STORY_CARDS[0]) => {
      // Parse price string like "от 4 900" to number
      const priceNum = parseInt(story.price.replace(/[^\d]/g, ''), 10) || 0;
      const res = await apiRequest("POST", "/api/cart/add-story", {
        storyId: story.id,
        title: story.title,
        price: priceNum,
        description: story.description,
        mood: story.mood
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart/total"] });
      setSelectedStory(null);
      toast({
        title: "Добавлено в корзину",
        description: "Позиция добавлена в вашу корзину",
      });
    },
    onError: (error: any) => {
      if (error?.message?.includes("уже в корзине")) {
        toast({
          title: "Уже в корзине",
          description: "Эта позиция уже добавлена в вашу корзину",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Ошибка",
          description: "Не удалось добавить в корзину",
          variant: "destructive",
        });
      }
    },
  });

  const filteredStories = selectedMood === "Все" 
    ? storyCards 
    : storyCards.filter(s => s.mood === selectedMood);

  // Add inspiration item to cart mutation
  const addInspirationToCartMutation = useMutation({
    mutationFn: async (item: typeof INSPIRATION_ITEMS[0]) => {
      const res = await apiRequest("POST", "/api/cart/add-story", {
        storyId: `insp-${item.id}`,
        title: item.title,
        price: item.price,
        description: `От партнёра: ${item.brand}`,
        mood: "Вдохновение"
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart/total"] });
      setSelectedInspiration(null);
      toast({
        title: "Добавлено в корзину",
        description: "Позиция добавлена в вашу корзину",
      });
    },
    onError: (error: any) => {
      if (error?.message?.includes("уже в корзине")) {
        toast({
          title: "Уже в корзине",
          description: "Эта позиция уже добавлена в вашу корзину",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Ошибка",
          description: "Не удалось добавить в корзину",
          variant: "destructive",
        });
      }
    },
  });

  // Add/update item in cart
  const updateCartMutation = useMutation({
    mutationFn: async ({ item, quantity }: { item: typeof INSPIRATION_ITEMS[0]; quantity: number }) => {
      const res = await apiRequest("POST", "/api/cart/add-story", {
        storyId: `insp-${item.id}`,
        title: item.title,
        price: item.price,
        description: `От партнёра: ${item.brand}`,
        mood: "Вдохновение",
        quantity
      });
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart/total"] });
      if (data.sessionId) {
        queryClient.invalidateQueries({ queryKey: ["/api/cart", data.sessionId] });
      }
    },
    onError: () => {},
  });

  // Handle quantity change for inspiration items
  const handleQuantityChange = async (item: typeof INSPIRATION_ITEMS[0], delta: number) => {
    const currentQty = itemQuantities[item.id] || 0;
    const newQty = Math.max(0, currentQty + delta);
    
    setItemQuantities(prev => ({
      ...prev,
      [item.id]: newQty
    }));

    // Always send to server with new quantity
    updateCartMutation.mutate({ item, quantity: newQty });
    
    if (newQty > 0 && currentQty === 0) {
      toast({
        title: "Добавлено в корзину",
        description: `${item.title} добавлено`,
      });
    } else if (newQty === 0) {
      toast({
        title: "Удалено из корзины",
        description: `${item.title} удалено`,
      });
    }
  };

  const addToWishlistMutation = useMutation({
    mutationFn: async (item: { title: string; brand: string }) => {
      return apiRequest("POST", "/api/wishlist", {
        title: item.title,
        description: `От партнёра: ${item.brand}`,
        isPublic: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
      toast({ title: "Добавлено в желания" });
    },
  });

  const handleLikeItem = (itemId: string, title: string, brand: string) => {
    if (!isAuthenticated) {
      setShowLoginModal(true);
      return;
    }
    
    if (likedItems.has(itemId)) {
      const newLiked = new Set(likedItems);
      newLiked.delete(itemId);
      setLikedItems(newLiked);
    } else {
      setLikedItems(new Set(likedItems).add(itemId));
      addToWishlistMutation.mutate({ title, brand });
    }
  };

  const handleRegistrationComplete = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/user-profile"] });
  };

  // Show registration form for authenticated users who haven't completed registration
  const showRegistrationForm = isAuthenticated && userProfile && !userProfile.profileCompleted;

  return (
    <div className="min-h-screen bg-background">
      {/* Registration Form Modal */}
      {showRegistrationForm && (
        <RegistrationForm onComplete={handleRegistrationComplete} />
      )}

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border/50">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between gap-4">
          {/* Left side - Navigation */}
          <nav className="flex items-center gap-6 flex-1">
            <button 
              onClick={() => setShowPhilosophyModal(true)}
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors hidden md:block"
              data-testid="link-philosophy"
            >
              Философия
            </button>
            <a 
              href="https://t.me/Hasarde_offline" 
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors hidden md:block"
              data-testid="link-journal"
            >
              Журнал
            </a>
            <button 
              onClick={() => setShowStoriesModal(true)}
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors hidden lg:block"
              data-testid="link-stories"
            >
              Истории
            </button>
            <button 
              onClick={() => setShowPartnersModal(true)}
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors hidden lg:block"
              data-testid="link-partners"
            >
              Партнёры
            </button>
            <button 
              onClick={() => setShowContactsModal(true)}
              className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors hidden lg:block"
              data-testid="link-contacts"
            >
              Контакты
            </button>
          </nav>
          
          {/* Center - Logo */}
          <button 
            onClick={() => setLocation("/")}
            className="flex items-center gap-3 hover:opacity-80 transition-opacity"
            data-testid="button-logo"
          >
            <Heart className="h-5 w-5 text-primary fill-primary/20" />
            <span className="font-serif text-xl tracking-[0.25em] uppercase">Aethel</span>
          </button>
          
          {/* Right side - Profile or Login */}
          <div className="flex items-center gap-2 flex-1 justify-end">
            {isAuthenticated ? (
              <>
                <CartIcon />
                <NotificationBell />
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={() => setLocation("/recipient")}
                  data-testid="button-profile"
                >
                  <Menu className="h-5 w-5" />
                </Button>
              </>
            ) : (
              <a href="/api/login">
                <Button 
                  variant="outline" 
                  size="sm"
                  className="rounded-full px-6 text-xs uppercase tracking-widest"
                >
                  Войти
                </Button>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-20">
        <div className={`absolute inset-0 transition-colors duration-300 ease-in-out ${
          activeTab === "organize" 
            ? "bg-gradient-to-b from-primary/5 via-background to-background" 
            : activeTab === "wishes"
            ? "bg-gradient-to-b from-rose-500/5 via-background to-background"
            : "bg-gradient-to-b from-muted/30 via-background to-background"
        }`} />
        
        <div className="container mx-auto px-6 relative z-10">
          <div className="text-center max-w-3xl mx-auto py-24">
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-8">
              {activeTab === "center" && "Искусство романтики"}
              {activeTab === "organize" && "Для организаторов"}
              {activeTab === "wishes" && "Для получателей"}
            </p>
            
            <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-light leading-[1.1] mb-8 tracking-tight">
              {activeTab === "center" && (
                <>
                  Идеальное свидание
                  <span className="block mt-2 text-primary">в один клик</span>
                </>
              )}
              {activeTab === "organize" && (
                <>
                  Создайте историю
                  <span className="block mt-2 text-primary">для неё или него</span>
                </>
              )}
              {activeTab === "wishes" && (
                <>
                  Расскажите о себе
                  <span className="block mt-2 text-primary">один раз</span>
                </>
              )}
            </h1>
            
            <p className="text-lg md:text-xl text-muted-foreground font-light leading-relaxed mb-12 max-w-xl mx-auto">
              {activeTab === "center" && "Платформа, превращающая романтическую идею в безупречное событие. Элегантно. Конфиденциально. Без усилий."}
              {activeTab === "organize" && "Соберите идеальный вечер из платья, цветов и ужина. Мы доставим сюрприз — она даже не узнает от кого."}
              {activeTab === "wishes" && "Создайте приватный профиль с предпочтениями. Получайте только то, что придётся по душе."}
            </p>
            
            {/* Action buttons or toggle */}
            <div className="flex flex-col items-center gap-6">
              {isAuthenticated && isProfileComplete ? (
                <>
                  {/* Desktop Toggle Slider - Hidden on mobile */}
                  <div className="relative bg-muted/60 rounded-full p-1.5 hidden md:inline-grid grid-cols-2">
                    {/* Droplet-style sliding indicator */}
                    <div 
                      className={`absolute top-1.5 bottom-1.5 w-[calc(50%-3px)] rounded-full bg-primary shadow-lg transition-all duration-500 ${
                        activeTab === "organize" 
                          ? "left-1.5" 
                          : activeTab === "wishes"
                          ? "left-[calc(50%+1.5px)]"
                          : "left-1/4 opacity-0"
                      }`}
                      style={{
                        transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
                      }}
                    />
                    {/* Center circle indicator */}
                    <div 
                      className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-primary/40 bg-background/80 z-20 transition-all duration-300 ${
                        activeTab === "center" ? "opacity-100 scale-100" : "opacity-0 scale-50"
                      }`}
                    />
                    <button
                      onClick={() => handleTabChange("organize")}
                      className={`relative z-10 px-8 py-3 text-sm uppercase tracking-widest transition-colors duration-300 rounded-full whitespace-nowrap text-center ${
                        activeTab === "organize" ? "text-primary-foreground font-medium" : "text-muted-foreground"
                      }`}
                      data-testid="toggle-organize"
                    >
                      Организовать свидание
                    </button>
                    <button
                      onClick={() => handleTabChange("wishes")}
                      className={`relative z-10 px-8 py-3 text-sm uppercase tracking-widest transition-colors duration-300 rounded-full whitespace-nowrap text-center ${
                        activeTab === "wishes" ? "text-primary-foreground font-medium" : "text-muted-foreground"
                      }`}
                      data-testid="toggle-wishes"
                    >
                      Выбрать желания
                    </button>
                  </div>

                  {/* Mobile Tabs - Visible only on mobile */}
                  <div className="flex md:hidden w-full max-w-sm border-b border-border">
                    <button
                      onClick={() => handleTabChange("organize")}
                      className={`flex-1 py-3 text-xs uppercase tracking-widest transition-all border-b-2 ${
                        activeTab === "organize" 
                          ? "border-primary text-primary" 
                          : "border-transparent text-muted-foreground"
                      }`}
                      data-testid="tab-organize-mobile"
                    >
                      Организовать
                    </button>
                    <button
                      onClick={() => handleTabChange("wishes")}
                      className={`flex-1 py-3 text-xs uppercase tracking-widest transition-all border-b-2 ${
                        activeTab === "wishes" 
                          ? "border-primary text-primary" 
                          : "border-transparent text-muted-foreground"
                      }`}
                      data-testid="tab-wishes-mobile"
                    >
                      Желания
                    </button>
                  </div>

                  {/* Center state hint */}
                  {activeTab === "center" && (
                    <div className="flex items-center gap-3 text-muted-foreground animate-pulse">
                      <MoveHorizontal className="h-5 w-5" />
                      <span className="text-sm">Сдвиньте ползунок, чтобы выбрать роль</span>
                    </div>
                  )}
                  

                </>
              ) : isAuthenticated ? (
                <Button 
                  size="lg" 
                  className="rounded-full px-10 py-6 text-sm uppercase tracking-widest"
                  onClick={() => setLocation("/recipient")}
                  data-testid="button-create-profile"
                >
                  Создать профиль
                </Button>
              ) : (
                <div className="flex flex-col sm:flex-row gap-4">
                  <a href="/api/login">
                    <Button 
                      size="lg" 
                      className="rounded-full px-10 py-6 text-sm uppercase tracking-widest"
                      data-testid="button-start-planning"
                    >
                      Организовать свидание
                    </Button>
                  </a>
                  <a href="/api/login">
                    <Button 
                      size="lg" 
                      variant="outline"
                      className="rounded-full px-10 py-6 text-sm uppercase tracking-widest"
                      data-testid="button-create-profile"
                    >
                      Создать профиль
                    </Button>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Content based on toggle - only show if user is authenticated and has profile */}
      <AnimatePresence mode="wait">
      {isAuthenticated && isProfileComplete && activeTab === "organize" && (
        <motion.div
          key="organize-content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
        >
          {/* SIGNATURE BOX - Exclusive Block */}
          <section className="py-24 bg-gradient-to-b from-background to-muted/30">
            <div className="container mx-auto px-6">
              <Card className="relative overflow-hidden border-primary/20 bg-card/50 backdrop-blur">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
                <CardContent className="relative p-12 md:p-16">
                  <div className="max-w-3xl mx-auto text-center">
                    <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full bg-primary/10 text-primary text-xs uppercase tracking-[0.3em]">
                      <Star className="h-3 w-3 fill-primary" />
                      Эксклюзив
                    </div>
                    
                    <h2 className="font-serif text-4xl md:text-5xl font-light mb-6 tracking-tight">
                      SIGNATURE BOX
                    </h2>
                    
                    <p className="text-xl text-muted-foreground font-light mb-4">
                      Бокс с платьем и приглашением
                    </p>
                    
                    <div className="h-px w-24 bg-primary/30 mx-auto my-8" />
                    
                    <p className="text-muted-foreground leading-relaxed mb-10 max-w-2xl mx-auto">
                      Это не просто вещь в коробке. Это физическое воплощение предвкушения. 
                      Она получает запечатанный ларец с нарядом и загадочным приглашением, 
                      детали которого известны только вам.
                    </p>
                    
                    <Button 
                      size="lg" 
                      className="rounded-full px-12 py-6 text-sm uppercase tracking-widest"
                      onClick={() => setShowSignatureBoxModal(true)}
                      data-testid="button-signature-box"
                    >
                      Создать Signature Box
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* Navigator Block - Immersion into Aethel */}
          <section className="py-24 bg-background">
            <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Путеводитель
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light">
                  Погружение в мир Aethel
                </h2>
              </div>
              
              <div className="max-w-3xl mx-auto">
                <Accordion type="single" collapsible className="space-y-4">
                  <AccordionItem value="how" className="border rounded-lg px-6 bg-card/30">
                    <AccordionTrigger className="py-6 hover:no-underline">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Key className="h-5 w-5 text-primary" />
                        </div>
                        <span className="font-serif text-lg">Как это работает</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-6">
                      <div className="grid md:grid-cols-3 gap-8 pt-4">
                        <div className="text-center">
                          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4 text-primary font-serif text-xl">1</div>
                          <h4 className="font-medium mb-2">Выберите опыт</h4>
                          <p className="text-sm text-muted-foreground">Платье, цветы, ресторан — соберите идеальный вечер</p>
                        </div>
                        <div className="text-center">
                          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4 text-primary font-serif text-xl">2</div>
                          <h4 className="font-medium mb-2">Укажите код</h4>
                          <p className="text-sm text-muted-foreground">Введите код партнёра — мы подберём размеры автоматически</p>
                        </div>
                        <div className="text-center">
                          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4 text-primary font-serif text-xl">3</div>
                          <h4 className="font-medium mb-2">Наслаждайтесь</h4>
                          <p className="text-sm text-muted-foreground">Мы организуем доставку и все детали вечера</p>
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="stories" className="border rounded-lg px-6 bg-card/30">
                    <AccordionTrigger className="py-6 hover:no-underline">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <BookOpen className="h-5 w-5 text-primary" />
                        </div>
                        <span className="font-serif text-lg">Истории</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-6">
                      <p className="text-muted-foreground mb-4">
                        Каталог готовых сценариев для особенных вечеров. От тихого ужина при свечах 
                        до грандиозного маскарада — выберите историю, которую хотите рассказать.
                      </p>
                      <Button variant="outline" className="rounded-full" onClick={() => document.getElementById("stories")?.scrollIntoView({ behavior: "smooth" })}>
                        Смотреть каталог
                      </Button>
                    </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="philosophy" className="border rounded-lg px-6 bg-card/30">
                    <AccordionTrigger className="py-6 hover:no-underline">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Shield className="h-5 w-5 text-primary" />
                        </div>
                        <span className="font-serif text-lg">Философия</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-6">
                      <div className="space-y-4 text-muted-foreground">
                        <p><strong className="text-foreground">Конфиденциальность:</strong> Данные получателя зашифрованы. Вы не увидите размеры и адреса — система подберёт всё автоматически.</p>
                        <p><strong className="text-foreground">Безопасность:</strong> Функция такси позволяет ей вызвать машину одним касанием в любой момент вечера.</p>
                        <p><strong className="text-foreground">Кураторство:</strong> Только проверенные партнёры премиум-класса: ателье, флористы, рестораны.</p>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="partners" className="border rounded-lg px-6 bg-card/30">
                    <AccordionTrigger className="py-6 hover:no-underline">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Users className="h-5 w-5 text-primary" />
                        </div>
                        <span className="font-serif text-lg">Для партнёров</span>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="pb-6">
                      <p className="text-muted-foreground mb-4">
                        Присоединяйтесь к клубу Aethel. Мы приглашаем ателье, флористов, рестораны 
                        и организаторов мероприятий, разделяющих нашу философию безупречного сервиса.
                      </p>
                      <Button variant="outline" className="rounded-full">
                        Подать заявку
                      </Button>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            </div>
          </section>

          {/* Your Next Story - Catalog */}
          <section id="stories" className="py-24 bg-muted/30">
            <div className="container mx-auto px-6">
              <div className="text-center mb-12">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Каталог-интрига
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light mb-4">
                  Ваша следующая история
                </h2>
                <p className="text-muted-foreground">
                  Выберите жанр вашего вечера
                </p>
              </div>
              
              {/* Mood Filter */}
              <div className="flex flex-wrap justify-center gap-3 mb-12">
                {dynamicMoodFilters.map(mood => (
                  <button
                    key={mood}
                    onClick={() => {
                      if (mood === "Al Chemia") {
                        setShowAlChemiaModal(true);
                      } else {
                        setSelectedMood(mood);
                      }
                    }}
                    className={`px-5 py-2 rounded-full text-xs uppercase tracking-widest transition-all ${
                      selectedMood === mood 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-card border border-border hover:border-primary/50"
                    }`}
                    data-testid={`filter-mood-${mood}`}
                  >
                    {mood}
                  </button>
                ))}
              </div>
              
              {/* Story Cards with Arrow Navigation */}
              <div className="relative">
                {/* Left Arrow */}
                <button
                  onClick={() => scrollByArrow(storyCardsRef, 'left')}
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-background/90 border border-border shadow-lg flex items-center justify-center hover:bg-card transition-colors -ml-4"
                  data-testid="button-scroll-left"
                >
                  <ChevronLeft className="h-5 w-5 text-foreground" />
                </button>
                
                {/* Right Arrow */}
                <button
                  onClick={() => scrollByArrow(storyCardsRef, 'right')}
                  className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-background/90 border border-border shadow-lg flex items-center justify-center hover:bg-card transition-colors -mr-4"
                  data-testid="button-scroll-right"
                >
                  <ChevronRight className="h-5 w-5 text-foreground" />
                </button>
                
                <div 
                  ref={storyCardsRef}
                  className="flex gap-6 overflow-x-auto pb-6 snap-x snap-mandatory scrollbar-hide scroll-smooth"
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  {filteredStories.map(story => (
                  <Card 
                    key={story.id}
                    className={`flex-shrink-0 w-72 h-96 relative overflow-hidden border-0 snap-center cursor-pointer group ${
                      story.isTemporarilyUnavailable ? 'pointer-events-none' : ''
                    }`}
                    onClick={() => !story.isTemporarilyUnavailable && setSelectedStory(story)}
                    data-testid={`card-story-${story.id}`}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-b ${story.gradient}`} />
                    <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20" />
                    
                    {/* Darkening overlay for temporarily unavailable */}
                    {story.isTemporarilyUnavailable && (
                      <>
                        <div className="absolute inset-0 bg-black/40 z-10" />
                        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-[200%] -rotate-45 bg-white/60 flex items-center justify-center" style={{ height: '60px' }}>
                          <p className="text-center text-[#3D0F1E] font-serif text-2xl font-bold italic tracking-wide">
                            В предвкушении
                          </p>
                        </div>
                      </>
                    )}
                    
                    <CardContent className="relative h-full flex flex-col justify-between p-8 text-white">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] opacity-70 mb-2">{story.mood}</p>
                      </div>
                      
                      <div>
                        <h3 className="font-serif text-2xl mb-3 group-hover:text-primary-foreground transition-colors">
                          {story.title}
                        </h3>
                        <p className="text-sm opacity-80">{story.price} ₽</p>
                        
                        {!story.isTemporarilyUnavailable && (
                          <div className="mt-6 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="inline-flex items-center gap-2 text-xs uppercase tracking-widest">
                              Открыть
                              <ChevronRight className="h-4 w-4" />
                            </span>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
                </div>
              </div>
            </div>
          </section>
          
          {/* Organize Inspiration - Masonry Layout with Add to Cart */}
          <section className="py-24 bg-background">
            <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Вдохновение
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light mb-6">
                  Добавьте в корзину то, о чём она мечтает.
                </h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Откройте для себя уникальные вещи и впечатления от наших партнёров.
                </p>
              </div>
              
              {/* Masonry Grid */}
              <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 max-w-6xl mx-auto">
                {INSPIRATION_ITEMS.map((item) => {
                  const qty = itemQuantities[item.id] || 0;
                  return (
                    <div 
                      key={item.id}
                      className="break-inside-avoid mb-6"
                    >
                      <Card 
                        className="group overflow-hidden border-0 bg-card/50 hover:bg-card transition-colors"
                        data-testid={`card-inspiration-organize-${item.id}`}
                      >
                        {/* Item image */}
                        <div 
                          className="relative cursor-pointer overflow-hidden"
                          style={{ height: item.height }}
                          onClick={() => setSelectedInspiration(item)}
                        >
                          <img 
                            src={item.image} 
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
                        </div>
                        
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 cursor-pointer" onClick={() => setSelectedInspiration(item)}>
                              <h3 className="font-medium text-sm mb-1">{item.title}</h3>
                              <p className="text-xs text-muted-foreground mb-2">{item.brand}</p>
                              <p className="text-sm font-medium text-primary">{item.price.toLocaleString('ru-RU')} ₽</p>
                            </div>
                            
                            {/* Add to cart button / counter */}
                            <div className="flex-shrink-0">
                              {qty === 0 ? (
                                <Button
                                  size="icon"
                                  variant="outline"
                                  className="h-8 w-8 rounded-full border-primary/30 hover:border-primary hover:bg-primary hover:text-primary-foreground transition-all"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleQuantityChange(item, 1);
                                  }}
                                  data-testid={`button-add-${item.id}`}
                                >
                                  <Plus className="h-4 w-4" />
                                </Button>
                              ) : (
                                <div className="flex items-center gap-1 bg-primary/10 rounded-full px-1 py-0.5">
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-6 w-6 rounded-full hover:bg-primary/20"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleQuantityChange(item, -1);
                                    }}
                                    data-testid={`button-minus-${item.id}`}
                                  >
                                    <Minus className="h-3 w-3" />
                                  </Button>
                                  <span className="text-sm font-medium min-w-[20px] text-center">{qty}</span>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-6 w-6 rounded-full hover:bg-primary/20"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleQuantityChange(item, 1);
                                    }}
                                    data-testid={`button-plus-${item.id}`}
                                  >
                                    <Plus className="h-3 w-3" />
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </motion.div>
      )}

      {/* Show default sections for non-authenticated or no profile */}
      {(!isAuthenticated || !isProfileComplete) && (
        <>
          {/* How It Works Section */}
          <section id="how-it-works" className="py-32 bg-background">
            <div className="container mx-auto px-6">
              <div className="text-center mb-20">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Процесс
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light">
                  Как это работает
                </h2>
              </div>
              
              <div className="grid md:grid-cols-2 gap-16 max-w-5xl mx-auto">
                {/* For Him */}
                <div className="group">
                  <div className="mb-8">
                    <span className="inline-block text-xs uppercase tracking-[0.3em] text-primary border border-primary/30 rounded-full px-4 py-2">
                      Организатор
                    </span>
                  </div>
                  
                  <h3 className="font-serif text-3xl font-light mb-6">Организуйте</h3>
                  <p className="text-muted-foreground leading-relaxed mb-8">
                    Создайте незабываемый вечер, не зная конфиденциальных деталей. 
                    Платформа автоматически подберёт размеры и организует доставку.
                  </p>
                  
                  <ul className="space-y-4 mb-10">
                    {[
                      "Визуальный конструктор свидания",
                      "Платье, букет, ресторан — всё включено",
                      "Единый платёж без скрытых комиссий",
                      "Опция такси для безопасности",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-4 text-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <a href="/api/login">
                    <Button 
                      className="rounded-full px-8 text-xs uppercase tracking-widest" 
                      data-testid="button-patron-start"
                    >
                      Начать планирование
                    </Button>
                  </a>
                </div>

                {/* For Her */}
                <div className="group">
                  <div className="mb-8">
                    <span className="inline-block text-xs uppercase tracking-[0.3em] text-primary border border-primary/30 rounded-full px-4 py-2">
                      Получатель
                    </span>
                  </div>
                  
                  <h3 className="font-serif text-3xl font-light mb-6">Получайте</h3>
                  <p className="text-muted-foreground leading-relaxed mb-8">
                    Создайте приватный профиль с предпочтениями. 
                    Получайте персонализированные сюрпризы с полным контролем.
                  </p>
                  
                  <ul className="space-y-4 mb-10">
                    {[
                      "Защищённый профиль с размерами",
                      "Вишлист желаний для партнёра",
                      "Полный контроль над сюрпризами",
                      "Кнопка вызова такси",
                    ].map((item, i) => (
                      <li key={i} className="flex items-start gap-4 text-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <a href="/api/login">
                    <Button 
                      variant="outline"
                      className="rounded-full px-8 text-xs uppercase tracking-widest" 
                      data-testid="button-recipient-start"
                    >
                      Создать профиль
                    </Button>
                  </a>
                </div>
              </div>
            </div>
          </section>

          {/* Experiences Section */}
          <section id="experiences" className="py-32 bg-muted/30">
            <div className="container mx-auto px-6">
              <div className="text-center mb-20">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Кураторская коллекция
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light mb-6">
                  Избранные впечатления
                </h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Только проверенные партнёры
                </p>
              </div>
              
              <div className="grid md:grid-cols-4 gap-8 max-w-5xl mx-auto">
                {[
                  { icon: Gift, title: "Платья", desc: "Ателье и дизайнеры" },
                  { icon: Sparkles, title: "Цветы", desc: "Авторская флористика" },
                  { icon: Star, title: "Рестораны", desc: "Изысканная кухня" },
                  { icon: Heart, title: "Впечатления", desc: "Уникальные активности" },
                ].map((item, i) => (
                  <Card key={i} className="text-center p-8 border-0 bg-card/50">
                    <CardContent className="p-0">
                      <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                        <item.icon className="h-6 w-6 text-primary" />
                      </div>
                      <h3 className="font-serif text-lg mb-2">{item.title}</h3>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">{item.desc}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </section>

          {/* Trust Section */}
          <section id="trust" className="py-32 bg-background">
            <div className="container mx-auto px-6">
              <div className="text-center mb-20">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Наши принципы
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light">
                  Доверие и безопасность
                </h2>
              </div>
              
              <div className="grid md:grid-cols-3 gap-12 max-w-4xl mx-auto">
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                    <Lock className="h-7 w-7 text-foreground/70" />
                  </div>
                  <h3 className="font-serif text-xl mb-3">Конфиденциальность</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Данные защищены шифрованием. Партнёр никогда не увидит адрес или размеры напрямую.
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                    <Star className="h-7 w-7 text-foreground/70" />
                  </div>
                  <h3 className="font-serif text-xl mb-3">Кураторский подход</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Только проверенные партнёры: ателье, флористы, рестораны премиум-класса.
                  </p>
                </div>
                
                <div className="text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-6">
                    <Shield className="h-7 w-7 text-foreground/70" />
                  </div>
                  <h3 className="font-serif text-xl mb-3">Безопасность</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Функция такси — полный контроль в руках получателя.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {/* WISHES MODE CONTENT */}
      {isAuthenticated && isProfileComplete && activeTab === "wishes" && (
        <motion.div
          key="wishes-content"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
        >
          {/* A. Exclusive Banner - Your Private Guide */}
          <section className="py-24 bg-gradient-to-b from-background to-muted/30">
            <div className="container mx-auto px-6">
              <Card className="relative overflow-hidden border-primary/20 bg-card/50 backdrop-blur">
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/10" />
                <CardContent className="relative p-12 md:p-16">
                  <div className="grid md:grid-cols-2 gap-12 items-center">
                    <div>
                      <h2 className="font-serif text-3xl md:text-4xl font-light mb-6 tracking-tight">
                        Ваш вишлист — ключ к идеальному сюрпризу.
                      </h2>
                      
                      <p className="text-lg text-muted-foreground font-light mb-8 leading-relaxed">
                        Расскажите о своих предпочтениях однажды. 
                        Получайте только то, что придётся по душе. Всегда.
                      </p>
                      
                      <Button 
                        size="lg" 
                        className="rounded-full px-10 py-6 text-sm uppercase tracking-widest"
                        onClick={() => setLocation("/recipient")}
                        data-testid="button-edit-profile"
                      >
                        Настроить профиль
                      </Button>
                    </div>
                    
                    {/* Stylized Profile Interface Preview */}
                    <div className="relative">
                      <Card className="bg-background/80 backdrop-blur border-border/50">
                        <CardContent className="p-6 space-y-4">
                          <div className="flex items-center gap-3 mb-6">
                            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                              <Shield className="h-5 w-5 text-primary" />
                            </div>
                            <span className="font-serif text-lg">Приватный профиль</span>
                          </div>
                          
                          {[
                            { icon: Heart, label: "Мой стиль", value: "••••••••" },
                            { icon: Sparkles, label: "Мои вкусы", value: "••••••••••" },
                            { icon: Gift, label: "Мои размеры", value: "••••" },
                            { icon: Lock, label: "Безопасность", value: "Активно" },
                          ].map((item, i) => (
                            <div key={i} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                              <div className="flex items-center gap-3">
                                <item.icon className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm">{item.label}</span>
                              </div>
                              <span className="text-sm text-muted-foreground font-mono">{item.value}</span>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </section>

          {/* B. Curated Partner Brands */}
          <section className="py-24 bg-background">
            <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Партнёры
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light mb-6">
                  Наши партнёры, которые разделяют ваши стандарты.
                </h2>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 max-w-4xl mx-auto mb-12">
                {PARTNER_BRANDS.map((brand) => (
                  <div
                    key={brand.id}
                    className="relative group"
                    onMouseEnter={() => setHoveredBrand(brand.id)}
                    onMouseLeave={() => setHoveredBrand(null)}
                  >
                    <div className="aspect-square rounded-lg bg-muted/50 border border-border/50 flex flex-col items-center justify-center p-4 transition-all group-hover:border-primary/30 group-hover:bg-muted overflow-hidden">
                      <img 
                        src={brand.logo} 
                        alt={brand.name}
                        className="w-full h-full object-contain transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    
                    {/* Hover tooltip */}
                    <div 
                      className={`absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-10 transition-all duration-200 ${
                        hoveredBrand === brand.id ? "opacity-100 visible" : "opacity-0 invisible"
                      }`}
                    >
                      <div className="bg-foreground text-background text-xs px-4 py-2 rounded-lg whitespace-nowrap shadow-lg">
                        <span className="font-medium">{brand.name}</span>
                        <br />
                        {brand.description}
                        <div className="absolute left-1/2 -translate-x-1/2 top-full w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-foreground" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <p className="text-center text-sm text-muted-foreground max-w-xl mx-auto">
                Мы тщательно отбираем партнёров, чтобы каждая деталь вашего сюрприза была безупречной.
              </p>
            </div>
          </section>

          {/* Story Scenarios for Wishlist - Add to Favorites */}
          <section className="py-24 bg-muted/30">
            <div className="container mx-auto px-6">
              <div className="text-center mb-12">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Сценарии
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light mb-4">
                  Сохраните историю, которая вам близка
                </h2>
                <p className="text-muted-foreground">
                  Добавьте понравившиеся сценарии в избранное
                </p>
              </div>
              
              {/* Mood Filter */}
              <div className="flex flex-wrap justify-center gap-3 mb-12">
                {dynamicMoodFilters.filter(m => m !== "Al Chemia").map(mood => (
                  <button
                    key={mood}
                    onClick={() => setSelectedMood(mood)}
                    className={`px-5 py-2 rounded-full text-xs uppercase tracking-widest transition-all ${
                      selectedMood === mood 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-card border border-border hover:border-primary/50"
                    }`}
                    data-testid={`filter-wish-mood-${mood}`}
                  >
                    {mood}
                  </button>
                ))}
              </div>
              
              {/* Story Cards with Arrow Navigation - matching organize page style */}
              <div className="relative max-w-6xl mx-auto">
                {/* Left Arrow */}
                <button
                  onClick={() => {
                    const container = document.getElementById('wishes-story-scroll');
                    if (container) container.scrollBy({ left: -300, behavior: 'smooth' });
                  }}
                  className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-background/90 border border-border shadow-lg flex items-center justify-center hover:bg-card transition-colors -ml-4"
                  data-testid="button-wishes-scroll-left"
                >
                  <ChevronLeft className="h-5 w-5 text-foreground" />
                </button>
                
                {/* Right Arrow */}
                <button
                  onClick={() => {
                    const container = document.getElementById('wishes-story-scroll');
                    if (container) container.scrollBy({ left: 300, behavior: 'smooth' });
                  }}
                  className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full bg-background/90 border border-border shadow-lg flex items-center justify-center hover:bg-card transition-colors -mr-4"
                  data-testid="button-wishes-scroll-right"
                >
                  <ChevronRight className="h-5 w-5 text-foreground" />
                </button>
                
                <div 
                  id="wishes-story-scroll"
                  className="flex gap-6 overflow-x-auto pb-6 snap-x snap-mandatory scroll-smooth"
                  style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                >
                  {filteredStories.map((story) => (
                    <Card 
                      key={story.id}
                      className={`flex-shrink-0 w-72 h-96 relative overflow-hidden border-0 snap-center cursor-pointer group ${
                        story.isTemporarilyUnavailable ? 'pointer-events-none' : ''
                      }`}
                      onClick={() => !story.isTemporarilyUnavailable && setSelectedStoryForWishlist(story)}
                      data-testid={`card-story-wish-${story.id}`}
                    >
                      <div className={`absolute inset-0 bg-gradient-to-b ${story.gradient}`} />
                      <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20" />
                      
                      {/* Darkening overlay for temporarily unavailable */}
                      {story.isTemporarilyUnavailable && (
                        <>
                          <div className="absolute inset-0 bg-black/40 z-10" />
                          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-[200%] -rotate-45 bg-white/60 flex items-center justify-center" style={{ height: '60px' }}>
                            <p className="text-center text-[#3D0F1E] font-serif text-2xl font-bold italic tracking-wide">
                              В предвкушении
                            </p>
                          </div>
                        </>
                      )}
                      
                      {/* Heart/Favorite button - hidden for unavailable */}
                      {!story.isTemporarilyUnavailable && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLikeItem(`story-${story.id}`, story.title, story.mood);
                          }}
                          className={`absolute top-4 right-4 z-10 w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                            likedItems.has(`story-${story.id}`) 
                              ? "bg-primary text-primary-foreground" 
                              : "bg-white/20 backdrop-blur-sm text-white hover:bg-white/30"
                          }`}
                          data-testid={`button-like-story-${story.id}`}
                        >
                          <Heart className={`h-5 w-5 ${likedItems.has(`story-${story.id}`) ? "fill-current" : ""}`} />
                        </button>
                      )}
                      
                      <CardContent className="relative h-full flex flex-col justify-between p-8 text-white">
                        <div>
                          <p className="text-xs uppercase tracking-[0.2em] opacity-70 mb-2">{story.mood}</p>
                        </div>
                        
                        <div>
                          <h3 className="font-serif text-2xl mb-3 group-hover:text-primary-foreground transition-colors">
                            {story.title}
                          </h3>
                          <p className="text-sm opacity-80">{story.price} ₽</p>
                          
                          {!story.isTemporarilyUnavailable && (
                            <div className="mt-6 opacity-0 group-hover:opacity-100 transition-opacity">
                              <span className="inline-flex items-center gap-2 text-xs uppercase tracking-widest">
                                Подробнее
                                <ChevronRight className="h-4 w-4" />
                              </span>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* C. Inspiration for Your Wishlist - Masonry Layout */}
          <section className="py-24 bg-background">
            <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground mb-4">
                  Вдохновение
                </p>
                <h2 className="font-serif text-4xl md:text-5xl font-light mb-6">
                  Добавьте в избранное то, о чём мечтаете.
                </h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Откройте для себя уникальные вещи и впечатления от наших партнёров.
                </p>
              </div>
              
              {/* Masonry Grid */}
              <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6 max-w-6xl mx-auto">
                {INSPIRATION_ITEMS.map((item) => (
                  <div 
                    key={item.id}
                    className="break-inside-avoid mb-6"
                  >
                    <Card 
                      className="group overflow-hidden border-0 bg-card/50 hover:bg-card transition-colors cursor-pointer"
                      onClick={() => setSelectedInspiration(item)}
                      data-testid={`card-inspiration-wishes-${item.id}`}
                    >
                      {/* Item image */}
                      <div 
                        className="relative overflow-hidden"
                        style={{ height: item.height }}
                      >
                        <img 
                          src={item.image} 
                          alt={item.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
                        
                        {/* Heart/Favorite button */}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLikeItem(item.id, item.title, item.brand);
                          }}
                          className={`absolute top-4 right-4 w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                            likedItems.has(item.id) 
                              ? "bg-primary text-primary-foreground" 
                              : "bg-background/80 text-foreground hover:bg-background"
                          }`}
                          data-testid={`button-like-wishes-${item.id}`}
                        >
                          <Heart className={`h-5 w-5 ${likedItems.has(item.id) ? "fill-current" : ""}`} />
                        </button>
                      </div>
                      
                      <CardContent className="p-4">
                        <h3 className="font-medium text-sm mb-1">{item.title}</h3>
                        <p className="text-xs text-muted-foreground mb-2">{item.brand}</p>
                        <p className="text-sm font-medium text-primary">{item.price.toLocaleString('ru-RU')} ₽</p>
                      </CardContent>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Wishes Footer */}
          <section className="py-16 bg-background border-t">
            <div className="container mx-auto px-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="flex flex-wrap justify-center md:justify-start gap-6 text-sm">
                  <a href="#" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
                    <HelpCircle className="h-4 w-4" />
                    Как это работает безопасно?
                  </a>
                  <a href="#" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Мои данные под защитой
                  </a>
                  <a href="#" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    Частые вопросы
                  </a>
                </div>
                
                <Button variant="outline" className="rounded-full gap-2">
                  <Lock className="h-4 w-4" />
                  Есть вопрос о конфиденциальности?
                </Button>
              </div>
            </div>
          </section>
        </motion.div>
      )}
      </AnimatePresence>

      {/* Login Modal for unauthenticated users */}
      <Dialog open={showLoginModal} onOpenChange={setShowLoginModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-center">
              Сохраните желание
            </DialogTitle>
            <DialogDescription className="text-center pt-4">
              Чтобы сохранить желание, создайте приватный профиль. 
              Это бесплатно и конфиденциально.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 pt-6">
            <a href="/api/login" className="w-full">
              <Button className="w-full rounded-full" size="lg">
                Создать профиль
              </Button>
            </a>
            <Button 
              variant="ghost" 
              onClick={() => setShowLoginModal(false)}
              className="text-muted-foreground"
            >
              Позже
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Signature Box Premium Modal */}
      <Dialog open={showSignatureBoxModal} onOpenChange={setShowSignatureBoxModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader className="text-center">
            <div className="mx-auto mb-6 w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Award className="h-8 w-8 text-primary" />
            </div>
            <DialogTitle className="font-serif text-2xl text-center">
              Signature Box — это премиум-сервис планирования
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4 text-center">
            <p className="text-muted-foreground leading-relaxed">
              В настоящее время Signature Box доступен только по предзаказу (от 7 дней).
            </p>
            
            <p className="text-muted-foreground leading-relaxed">
              Мы не делаем массовых коробок. Каждый бокс — это индивидуальная работа с партнёрами, 
              пошив и логистика. Мы сознательно идём на это, чтобы гарантировать качество 
              каждого элемента и полную конфиденциальность.
            </p>
            
            <p className="font-medium text-foreground italic">
              Это не ограничение. Это наш стандарт.
            </p>
          </div>
          
          <div className="flex flex-col gap-3 pt-4">
            <Button 
              className="w-full rounded-full" 
              size="lg"
              onClick={() => {
                setShowSignatureBoxModal(false);
                setShowChoiceModal(true);
              }}
              data-testid="button-plan-ahead"
            >
              <Clock className="h-4 w-4 mr-2" />
              Запланировать идеальный вечер
            </Button>
            <Button 
              variant="ghost" 
              onClick={() => {
                setShowSignatureBoxModal(false);
                toast({
                  title: "Срочные варианты",
                  description: "Раздел срочных вариантов находится в разработке",
                });
              }}
              className="text-muted-foreground"
              data-testid="button-urgent-options"
            >
              Показать срочные варианты
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Choice Modal - Two Option Cards */}
      <Dialog open={showChoiceModal} onOpenChange={setShowChoiceModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader className="text-center pb-6">
            <DialogTitle className="font-serif text-2xl uppercase tracking-widest">Создать Signature Box</DialogTitle>
            <DialogDescription className="text-muted-foreground mt-2">
              Выберите способ создания вашего идеального вечера
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid md:grid-cols-2 gap-6">
            {/* Constructor Option */}
            <Card className="hover-elevate cursor-pointer" onClick={() => { setShowChoiceModal(false); setShowConstructorModal(true); }}>
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                  <Sparkles className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-serif text-xl uppercase tracking-widest mb-3">Конструктор</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Соберите уникальный бокс из отдельных элементов
                </p>
                <Button 
                  className="w-full rounded-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowChoiceModal(false);
                    setShowConstructorModal(true);
                  }}
                  data-testid="button-open-constructor"
                >
                  Перейти к созданию
                </Button>
              </CardContent>
            </Card>

            {/* Ready Solutions Option */}
            <Card className="hover-elevate cursor-pointer" onClick={() => { setShowChoiceModal(false); setShowSolutionsModal(true); }}>
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-6 rounded-full bg-primary/10 flex items-center justify-center">
                  <Gift className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-serif text-xl uppercase tracking-widest mb-3">Готовые решения</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Готовые легенды из нашей коллекции
                </p>
                <Button 
                  className="w-full rounded-full"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowChoiceModal(false);
                    setShowSolutionsModal(true);
                  }}
                  data-testid="button-open-solutions"
                >
                  Выбрать
                </Button>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      {/* Constructor Modal - 80% Screen */}
      <Dialog open={showConstructorModal} onOpenChange={setShowConstructorModal}>
        <DialogContent className="max-w-[80vw] w-full h-[80vh] max-h-[80vh] p-0 overflow-hidden flex flex-col">
          <div className="p-8 border-b">
            <h2 className="font-serif text-2xl uppercase tracking-widest">Конструктор</h2>
            <p className="text-muted-foreground text-sm mt-2">Соберите уникальный бокс из отдельных элементов</p>
          </div>
          
          <ScrollArea className="flex-1 p-8">
            <div className="max-w-2xl mx-auto space-y-8">
              {/* Location Field */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <MapPin className="h-4 w-4 text-primary" />
                  Локация
                </Label>
                <Select 
                  value={builderLocation} 
                  onValueChange={(val) => {
                    setBuilderLocation(val);
                    setBuilderLocationPartner("");
                  }}
                >
                  <SelectTrigger data-testid="select-builder-location">
                    <SelectValue placeholder="Выберите тип локации" />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATION_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {builderLocation && builderLocation !== "surprise" && PARTNER_ORGANIZATIONS[builderLocation]?.length > 0 && (
                  <Select value={builderLocationPartner} onValueChange={setBuilderLocationPartner}>
                    <SelectTrigger data-testid="select-builder-partner" className="mt-2">
                      <SelectValue placeholder="Выберите заведение" />
                    </SelectTrigger>
                    <SelectContent>
                      {PARTNER_ORGANIZATIONS[builderLocation].map((partner) => (
                        <SelectItem key={partner.value} value={partner.value}>{partner.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Dress Style Field */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Платье
                </Label>
                <div className="flex flex-wrap gap-2">
                  {DRESS_STYLES.map((style) => (
                    <Button
                      key={style.value}
                      type="button"
                      variant={builderDressStyle === style.value ? "default" : "outline"}
                      size="sm"
                      className="rounded-full"
                      onClick={() => setBuilderDressStyle(style.value)}
                      data-testid={`chip-dress-${style.value}`}
                    >
                      {style.label}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Идеальный размер будет подобран на основе приватного профиля получательницы
                </p>
              </div>

              {/* Invitation Format Field */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Mail className="h-4 w-4 text-primary" />
                  Приглашение
                </Label>
                <RadioGroup value={builderInviteFormat} onValueChange={setBuilderInviteFormat} className="space-y-2">
                  {INVITE_FORMATS.map((format) => (
                    <div key={format.value} className="flex items-center space-x-3">
                      <RadioGroupItem value={format.value} id={`invite-${format.value}`} />
                      <Label htmlFor={`invite-${format.value}`} className="text-sm font-normal cursor-pointer">
                        {format.label}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
                <Textarea 
                  placeholder="Сегодня в 20:00 тебя ждёт нечто большее, чем ужин. Доверься мне."
                  value={builderInviteText}
                  onChange={(e) => setBuilderInviteText(e.target.value)}
                  className="mt-3 min-h-[80px]"
                  data-testid="textarea-invite-text"
                />
                {builderInviteFormat === "cassette" && (
                  <p className="text-xs text-muted-foreground mt-2 italic">
                    С Вами свяжется наш менеджер для записи
                  </p>
                )}
              </div>

              {/* Extras Field */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Gift className="h-4 w-4 text-primary" />
                  Дополнения (опционально)
                </Label>
                <div className="grid grid-cols-2 gap-3">
                  {EXTRAS.map((extra) => (
                    <div key={extra.value} className="flex items-center space-x-3">
                      <Checkbox 
                        id={`extra-${extra.value}`}
                        checked={builderExtras.includes(extra.value)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setBuilderExtras([...builderExtras, extra.value]);
                          } else {
                            setBuilderExtras(builderExtras.filter(e => e !== extra.value));
                          }
                        }}
                      />
                      <Label htmlFor={`extra-${extra.value}`} className="text-sm font-normal cursor-pointer">
                        {extra.label} <span className="text-muted-foreground">(+{extra.price.toLocaleString('ru-RU')} ₽)</span>
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Transfer Field */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Award className="h-4 w-4 text-primary" />
                  Трансфер
                </Label>
                <div className="flex flex-wrap gap-2">
                  {TRANSFER_OPTIONS.map((option) => (
                    <Button
                      key={option.value}
                      type="button"
                      variant={builderTransfer === option.value ? "default" : "outline"}
                      size="sm"
                      className="rounded-full"
                      onClick={() => setBuilderTransfer(option.value)}
                      data-testid={`chip-transfer-${option.value}`}
                    >
                      {option.label}
                      {option.price > 0 && <span className="ml-1 text-xs">(+{option.price.toLocaleString('ru-RU')} ₽)</span>}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Вызов такси будет активирован в аккаунте партнёра в приложении в указанное время. Партнёр получит уведомление.
                </p>
              </div>

              {/* Delivery Field */}
              <div className="space-y-3">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <Gift className="h-4 w-4 text-primary" />
                  Курьерская доставка бокса
                </Label>
                <RadioGroup value={builderDelivery} onValueChange={setBuilderDelivery} className="space-y-3">
                  {DELIVERY_OPTIONS.map((option) => (
                    <div key={option.value} className="flex items-start space-x-3">
                      <RadioGroupItem value={option.value} id={`delivery-${option.value}`} className="mt-1" />
                      <div className="flex-1">
                        <Label htmlFor={`delivery-${option.value}`} className="text-sm font-normal cursor-pointer">
                          {option.label}
                          {option.price > 0 && <span className="text-muted-foreground ml-1">(+{option.price.toLocaleString('ru-RU')} ₽)</span>}
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">{option.description}</p>
                      </div>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            </div>
          </ScrollArea>

          {/* Bottom CTA Section */}
          <div className="p-8 border-t bg-muted/30">
            <div className="max-w-2xl mx-auto">
              {builderPrice !== null && (
                <div className="text-center mb-4">
                  <p className="text-sm text-muted-foreground">Итого:</p>
                  <p className="text-3xl font-serif">{builderPrice.toLocaleString('ru-RU')} ₽</p>
                </div>
              )}
              <Button 
                className="w-full rounded-full" 
                size="lg"
                onClick={() => {
                  const basePrice = 25000;
                  const extrasTotal = builderExtras.reduce((sum, ext) => {
                    const extra = EXTRAS.find(e => e.value === ext);
                    return sum + (extra?.price || 0);
                  }, 0);
                  const transferPrice = TRANSFER_OPTIONS.find(t => t.value === builderTransfer)?.price || 0;
                  const deliveryPrice = DELIVERY_OPTIONS.find(d => d.value === builderDelivery)?.price || 0;
                  setBuilderPrice(basePrice + extrasTotal + transferPrice + deliveryPrice);
                }}
                data-testid="button-calculate-price"
              >
                Рассчитать стоимость
              </Button>
              {builderPrice !== null && (
                <Button 
                  className="w-full rounded-full mt-3" 
                  size="lg"
                  variant="default"
                  onClick={() => {
                    toast({ title: "Заказ создан", description: "Мы свяжемся с вами для подтверждения деталей" });
                    setShowConstructorModal(false);
                  }}
                  data-testid="button-create-order"
                >
                  Оформить заказ
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Ready Solutions Modal - 93% Screen */}
      <Dialog open={showSolutionsModal} onOpenChange={setShowSolutionsModal}>
        <DialogContent className="max-w-[93vw] w-full h-[90vh] max-h-[90vh] p-0 overflow-hidden flex flex-col">
          <div className="p-8 border-b">
            <h2 className="font-serif text-2xl uppercase tracking-widest">Готовые решения</h2>
            <p className="text-muted-foreground text-sm mt-2">Готовые легенды из нашей коллекции</p>
          </div>
          
          <div className="flex-1 p-8 overflow-auto">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {readySolutions.map((solution) => (
                <Card 
                  key={solution.id} 
                  className={`cursor-pointer transition-all ${
                    selectedSolution === solution.id 
                      ? "ring-2 ring-primary shadow-lg" 
                      : "hover-elevate"
                  }`}
                  data-testid={`card-solution-${solution.id}`}
                  onClick={() => setSelectedSolution(selectedSolution === solution.id ? null : solution.id)}
                >
                  <div className="h-[140px] bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <Sparkles className="h-10 w-10 text-primary/40" />
                  </div>
                  <CardContent className="p-5">
                    <h3 className="font-serif text-lg mb-2">{solution.title}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{solution.description}</p>
                    <p className="text-xl font-serif text-primary mb-4">{solution.price.toLocaleString('ru-RU')} ₽</p>
                    <Button 
                      variant={selectedSolution === solution.id ? "default" : "outline"}
                      size="sm"
                      className="w-full rounded-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSolution(selectedSolution === solution.id ? null : solution.id);
                      }}
                      data-testid={`button-select-${solution.id}`}
                    >
                      {selectedSolution === solution.id ? "Выбрано" : "Выбрать этот вариант"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>

          {/* Bottom CTA Section */}
          <div className="border-t p-4 bg-background">
            <div className="flex flex-col items-center gap-2 max-w-md mx-auto">
              <Button 
                size="lg"
                className="rounded-full px-10 py-5 text-sm uppercase tracking-widest"
                disabled={selectedSolution === null}
                onClick={() => {
                  toast({ 
                    title: "Переход к оплате", 
                    description: "Функция оплаты находится в разработке" 
                  });
                }}
                data-testid="button-proceed-to-payment"
              >
                Перейти к оплате и подтверждению заказа
              </Button>
              <a 
                href="#" 
                className="text-xs text-muted-foreground hover:text-foreground transition-colors underline"
                onClick={(e) => {
                  e.preventDefault();
                  toast({ title: "Условия предзаказа", description: "Страница с условиями в разработке" });
                }}
              >
                Ознакомиться с условиями предзаказа и доставки
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Philosophy Modal */}
      <Dialog open={showPhilosophyModal} onOpenChange={setShowPhilosophyModal}>
        <DialogContent className="max-w-[78vw] w-full h-[85vh] max-h-[85vh] p-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-12 md:p-16 max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <Heart className="h-8 w-8 text-primary fill-primary/20 mx-auto mb-4" />
                <h2 className="font-serif text-4xl tracking-wide mb-4">Aethel</h2>
              </div>

              <div className="space-y-8 text-muted-foreground leading-relaxed">
                <p className="text-lg">
                  Мы существуем в мире, где подлинное внимание стало редкой валютой, а время — самым дефицитным ресурсом. 
                  Романтика зачастую сводится к шаблонному ужину и предсказуемому букету. Aethel бросает вызов этой реальности.
                </p>

                <p className="text-foreground font-medium text-center italic">
                  Наша философия строится на трёх незыблемых столпах, которые переопределяют само понятие романтического жеста.
                </p>

                <Separator className="my-8" />

                <div className="space-y-4">
                  <h3 className="font-serif text-2xl text-foreground">1. Предвкушение как искусство</h3>
                  <p>
                    Мы верим, что высшая форма роскоши — не вещь, а эмоция, растянутая во времени. 
                    Магия заключена не в моменте «вау», а в трепетном ожидании, в расшифровке намёка, 
                    в тактильном шелесте запечатанного конверта.
                  </p>
                  <p className="text-sm border-l-2 border-primary/30 pl-4">
                    <span className="font-medium text-foreground">Что это значит:</span> Мы проектируем не просто свидания, а нарративы. 
                    Каждый наш бокс, каждое приглашение — это первая глава истории, которую допишут вдвоём. 
                    Мы создаём пространство для загадки, потому что именно незнание рождает самое яркое воображение.
                  </p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-serif text-2xl text-foreground">2. Конфиденциальность как высшая форма уважения</h3>
                  <p>
                    В эпоху, когда личные данные стали разменной монетой, мы объявляем приватность новой элегантностью. 
                    Наша технология — это «чёрный ящик» чувств.
                  </p>
                  <p className="text-sm border-l-2 border-primary/30 pl-4">
                    <span className="font-medium text-foreground">Что это значит:</span> Её размеры, точные адреса, предпочтения — 
                    это священные данные, которыми она доверяет только нам. Он выбирает платье, не видя цифр на бирке. 
                    Он указывает время, не вбивая её адрес. Мы — безупречные и непроницаемые посредники, гарантирующие, 
                    что сюрприз будет идеально подогнан физически и останется абсолютной тайной — вплоть до нужной секунды.
                  </p>
                  <p className="text-center text-foreground font-medium italic mt-4">
                    Здесь доверие — не абстракция, а архитектура нашего сервиса.
                  </p>
                </div>

                <div className="space-y-4">
                  <h3 className="font-serif text-2xl text-foreground">3. Безупречность как обязанность, а не опция</h3>
                  <p>
                    Мы отвергаем культуру «достаточно хорошо». Каждый элемент, от нити в платье до интонации курьера-посланника, 
                    проходит кураторский отбор.
                  </p>
                  <p className="text-sm border-l-2 border-primary/30 pl-4">
                    <span className="font-medium text-foreground">Что это значит:</span> Мы работаем не с агрегаторами, а с мастерами и энтузиастами: 
                    с ателье, для которых важен силуэт, а не оборот; с ресторанами, где ценят тишину разговора; 
                    с флористами, понимающими язык цветов. Наша роль — быть безжалостным фильтром качества 
                    и бесшовным дирижёром этой сложной симфонии, чтобы для клиента она оставалась одной красивой и простой мелодией.
                  </p>
                </div>

                <Separator className="my-8" />

                <div className="text-center space-y-4">
                  <p className="text-foreground font-medium">
                    Наша конечная цель — не организовать свидание.
                  </p>
                  <p>
                    Наша цель — вернуть вам время для чувств, пространство для интриги и уверенность в безупречности. 
                    Мы берём на себя груз логистики, стресс планирования и риск ошибки, чтобы вы могли сосредоточиться 
                    на единственном, что имеет значение: на создании вашей общей легенды.
                  </p>
                  <p className="font-serif text-xl text-primary mt-8">
                    Aethel. Не просто сервис. Это этика отношений, закодированная в технологии.
                  </p>
                  
                  <Button 
                    size="lg"
                    className="rounded-full px-12 py-6 text-sm uppercase tracking-widest mt-8"
                    onClick={() => {
                      setShowPhilosophyModal(false);
                      setTimeout(() => {
                        document.getElementById("stories")?.scrollIntoView({ behavior: "smooth" });
                      }, 100);
                    }}
                    data-testid="button-create-story-philosophy"
                  >
                    Создать историю
                  </Button>
                </div>
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Stories Modal */}
      <Dialog open={showStoriesModal} onOpenChange={setShowStoriesModal}>
        <DialogContent className="max-w-[80vw] w-full h-[80vh] max-h-[80vh] p-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-12 md:p-16 max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <BookOpen className="h-8 w-8 text-primary mx-auto mb-4" />
                <h2 className="font-serif text-4xl tracking-wide mb-4">Истории</h2>
              </div>

              <div className="space-y-8 text-muted-foreground leading-relaxed text-lg">
                <p>
                  Наш путь только начался. Для нас каждый ваш заказ — это больше чем транзакция: 
                  это доверие, которое вы нам оказываете, и исключительный опыт, который учит нас тоньше понимать, 
                  что значит создавать идеальные моменты.
                </p>

                <p>
                  Каждая деталь вашего сценария, каждое впечатление от его воплощения — это бесценные уроки. 
                  Они помогают нам оттачивать наш вкус, делать сервис более продуманным и уверенно расти, 
                  оставаясь верными своему подходу.
                </p>

                <p>
                  Ваши отзывы — это не просто оценка. Это важные заметки на полях нашей общей книги. 
                  Те самые живые впечатления и слова, которые мы собираем с особым вниманием. 
                  Они — основа для нашего развития и для вдохновения тех, кто придет после вас. 
                  Мы хотим строить Aethel не в тишине, а в диалоге с теми, кто ценит глубину, красоту 
                  и внимание к деталям. Давайте создавать это будущее вместе — шаг за шагом, история за историей.
                </p>

                <div className="text-center pt-8">
                  <Button 
                    size="lg"
                    className="rounded-full px-12 py-6 text-sm uppercase tracking-widest"
                    onClick={() => {
                      setShowStoriesModal(false);
                      setTimeout(() => {
                        document.getElementById("stories")?.scrollIntoView({ behavior: "smooth" });
                      }, 100);
                    }}
                    data-testid="button-create-story-stories"
                  >
                    Создать историю
                  </Button>
                </div>
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Partners Modal */}
      <Dialog open={showPartnersModal} onOpenChange={setShowPartnersModal}>
        <DialogContent className="max-w-[80vw] w-full h-[80vh] max-h-[80vh] p-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-12 md:p-16 max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <Users className="h-8 w-8 text-primary mx-auto mb-4" />
                <h2 className="font-serif text-4xl tracking-wide mb-4">Партнёры</h2>
              </div>

              <div className="space-y-8 text-muted-foreground leading-relaxed text-lg">
                <p>
                  Мы находимся в стадии формирования нашего круга — сообщества партнёров, которые разделяют 
                  наше стремление к безупречности и веру в силу деталей. Мы ищем не просто поставщиков, 
                  а единомышленников-создателей: мастеров, художников и хранителей атмосферы, для которых 
                  их дело — это не услуга, а личное высказывание.
                </p>

                <p>
                  Если вы владеете ателье, где шьют не просто платья, а воплощают характер; если ваш ресторан — 
                  это место, где создают не просто ужин, а эмоциональный ландшафт; если вы флорист, для которого 
                  букет — это зашифрованное послание, — то ваше место именно здесь.
                </p>

                <p>
                  Стать партнёром Aethel — значит войти в закрытую экосистему, где ценят не объём, а исключительность. 
                  Где ваш продукт будет представлен тем, кто способен его по-настоящему оценить. Где мы возьмём на себя 
                  всю сложность координации и логистики, а вам останется самое важное — творить в рамках своего мастерства, 
                  зная, что ваш труд станет частью чьей-то личной легенды.
                </p>

                <p>
                  Наша миссия — превращать желания в незабываемые истории. Если вы чувствуете, что ваша философия 
                  резонирует с нашей, давайте обсудим, как мы можем создавать это волшебство вместе.
                </p>

                <div className="text-center pt-8">
                  <Button 
                    size="lg"
                    className="rounded-full px-12 py-6 text-sm uppercase tracking-widest"
                    onClick={() => {
                      setShowPartnersModal(false);
                      setShowPartnerConditionsModal(true);
                    }}
                    data-testid="button-join-partners"
                  >
                    Войти в круг партнёров
                  </Button>
                </div>
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Partner Conditions Modal */}
      <Dialog open={showPartnerConditionsModal} onOpenChange={setShowPartnerConditionsModal}>
        <DialogContent className="max-w-[75vw] w-full h-[85vh] max-h-[85vh] p-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-12 md:p-16 max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="font-serif text-3xl tracking-wide mb-2">Условия партнёрства Aethel</h2>
                <p className="text-muted-foreground text-lg">(Стартовое предложение)</p>
              </div>

              <div className="space-y-10 text-muted-foreground leading-relaxed">
                {/* Section 1 */}
                <div>
                  <h3 className="font-serif text-xl text-foreground mb-4">1. Что мы предлагаем партнёрам (Ваша выгода)</h3>
                  <div className="space-y-4 pl-4">
                    <p>
                      <span className="text-foreground font-medium">Пилотный период 6 месяцев без комиссий.</span> Вы получаете 100% оплаты от каждого клиента, которого мы к вам приведём. Наша цель — доказать ценность сотрудничества на деле.
                    </p>
                    <p>
                      <span className="text-foreground font-medium">Эксклюзивная аудитория.</span> Доступ к клиентам, для которых главное — качество, впечатления и приватность, а не поиск самой низкой цены.
                    </p>
                    <p>
                      <span className="text-foreground font-medium">Значимое продвижение.</span> Мы представим ваш бренд как часть эксклюзивного мира Aethel. Взамен (в рамках бартера) попросим 1-2 публикации о нашем партнёрстве в ваших соцсетях или возможность профессиональной съёмки.
                    </p>
                    <p>
                      <span className="text-foreground font-medium">Полная организационная работа.</span> Мы берём на себя все коммуникации с клиентом, сбор пожеланий и логистику запроса.
                    </p>
                  </div>
                </div>

                {/* Section 2 */}
                <div>
                  <h3 className="font-serif text-xl text-foreground mb-4">2. Что важно для нас (Наши стандарты)</h3>
                  <div className="space-y-4 pl-4">
                    <p>
                      <span className="text-foreground font-medium">Безупречное качество.</span> Уровень услуги для нашего клиента должен быть таким же высоким, как и для вашего самого взыскательного гостя. Мы ведём к вам тех, кто ценит детали.
                    </p>
                    <p>
                      <span className="text-foreground font-medium">Абсолютная конфиденциальность.</span> Все данные клиента (контакты, история заказов) — строго конфиденциальны. Прямой контакт с клиентом в обход Aethel исключён.
                    </p>
                    <p>
                      <span className="text-foreground font-medium">Приоритет и гибкость.</span> Готовность подтверждать бронирования и заказы от Aethel в приоритетном порядке и идти навстречу нестандартным пожеланиям.
                    </p>
                    <p>
                      <span className="text-foreground font-medium">Партнёрский тариф.</span> Фиксированная стоимость вашей услуги/товара для клиентов Aethel, согласованная на период сотрудничества.
                    </p>
                  </div>
                </div>

                {/* Section 3 */}
                <div>
                  <h3 className="font-serif text-xl text-foreground mb-4">3. Перспектива (После 6-ти месяцев)</h3>
                  <div className="space-y-4 pl-4">
                    <p>
                      <span className="text-foreground font-medium">Комиссия Aethel:</span> Всего 7% от суммы заказа по нашему партнёрскому тарифу. Одна из самых низких на рынке для премиального сегмента.
                    </p>
                    <p>
                      Детали платежей и документооборота будут прописаны в индивидуальном договоре по итогам успешного пилотного периода.
                    </p>
                  </div>
                </div>

                <div className="text-center pt-8">
                  <Button 
                    size="lg"
                    className="rounded-full px-12 py-6 text-sm uppercase tracking-widest"
                    onClick={() => {
                      setShowPartnerConditionsModal(false);
                      setShowPartnerFormModal(true);
                    }}
                    data-testid="button-partner-next"
                  >
                    Далее
                  </Button>
                </div>
              </div>
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Partner Application Form Modal */}
      <Dialog open={showPartnerFormModal} onOpenChange={(open) => {
        setShowPartnerFormModal(open);
        if (!open) {
          setPartnerFormSubmitted(false);
          setPartnerFormData({
            brandName: "",
            contactName: "",
            phone: "",
            email: "",
            direction: "",
            approach: "",
            website: "",
            specialConditions: "",
            confidentiality: "",
            agreedToTerms: false
          });
        }
      }}>
        <DialogContent className="max-w-[75vw] w-full h-[90vh] max-h-[90vh] p-0 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="p-12 md:p-16 max-w-3xl mx-auto">
              {partnerFormSubmitted ? (
                <div className="text-center py-16">
                  <Check className="h-16 w-16 text-primary mx-auto mb-6" />
                  <h2 className="font-serif text-3xl tracking-wide mb-4">Заявка отправлена</h2>
                  <p className="text-muted-foreground text-lg mb-8">
                    Благодарим за интерес к партнёрству с Aethel. Мы рассмотрим вашу заявку и свяжемся с вами в ближайшее время.
                  </p>
                  <Button 
                    variant="outline"
                    onClick={() => setShowPartnerFormModal(false)}
                    data-testid="button-close-partner-form"
                  >
                    Закрыть
                  </Button>
                </div>
              ) : (
                <>
                  <div className="text-center mb-10">
                    <h2 className="font-serif text-3xl tracking-wide mb-3">Расскажите о своём деле</h2>
                    <p className="text-muted-foreground text-lg">
                      Мы заинтересованы в долгосрочном сотрудничестве с теми, кто разделяет наши стандарты качества и конфиденциальности.
                    </p>
                  </div>

                  <div className="space-y-10">
                    {/* Section 1: Contact Information */}
                    <div>
                      <h3 className="font-serif text-xl text-foreground mb-6">1. Контактная информация</h3>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="brandName" className="text-sm font-medium">
                            Название вашего бренда / ателье / заведения <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="brandName"
                            value={partnerFormData.brandName}
                            onChange={(e) => setPartnerFormData(prev => ({ ...prev, brandName: e.target.value }))}
                            className="mt-2"
                            data-testid="input-partner-brand"
                          />
                        </div>
                        <div>
                          <Label htmlFor="contactName" className="text-sm font-medium">
                            Ваше имя и должность <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="contactName"
                            value={partnerFormData.contactName}
                            onChange={(e) => setPartnerFormData(prev => ({ ...prev, contactName: e.target.value }))}
                            className="mt-2"
                            data-testid="input-partner-contact"
                          />
                        </div>
                        <div>
                          <Label htmlFor="phone" className="text-sm font-medium">
                            Контактный телефон <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="phone"
                            type="tel"
                            value={partnerFormData.phone}
                            onChange={(e) => setPartnerFormData(prev => ({ ...prev, phone: e.target.value }))}
                            className="mt-2"
                            data-testid="input-partner-phone"
                          />
                        </div>
                        <div>
                          <Label htmlFor="email" className="text-sm font-medium">
                            Электронная почта <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="email"
                            type="email"
                            value={partnerFormData.email}
                            onChange={(e) => setPartnerFormData(prev => ({ ...prev, email: e.target.value }))}
                            className="mt-2"
                            data-testid="input-partner-email"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section 2: About Your Business */}
                    <div>
                      <h3 className="font-serif text-xl text-foreground mb-6">2. О вашем деле (Самая важная часть)</h3>
                      <div className="space-y-4">
                        <div>
                          <Label htmlFor="direction" className="text-sm font-medium">
                            Направление <span className="text-destructive">*</span>
                          </Label>
                          <Select
                            value={partnerFormData.direction}
                            onValueChange={(value) => setPartnerFormData(prev => ({ ...prev, direction: value }))}
                          >
                            <SelectTrigger className="mt-2" data-testid="select-partner-direction">
                              <SelectValue placeholder="Выберите направление" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="atelier">Ателье / Дизайнер одежды</SelectItem>
                              <SelectItem value="restaurant">Ресторан / Лаунж-бар</SelectItem>
                              <SelectItem value="florist">Флористическая студия</SelectItem>
                              <SelectItem value="confectionery">Кондитерская / Мастер по шоколаду</SelectItem>
                              <SelectItem value="experiences">Организация впечатлений (мастер-классы, квесты, частные экскурсии)</SelectItem>
                              <SelectItem value="other">Другое (уточните ниже)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label htmlFor="approach" className="text-sm font-medium">
                            Коротко опишите ваш подход к работе. Что для вас самое важное в общении с клиентом? <span className="text-destructive">*</span>
                          </Label>
                          <Textarea
                            id="approach"
                            value={partnerFormData.approach}
                            onChange={(e) => setPartnerFormData(prev => ({ ...prev, approach: e.target.value }))}
                            placeholder="Для нас важно создавать не просто платья, а чувство уверенности и уникальности..."
                            className="mt-2 min-h-[120px]"
                            data-testid="textarea-partner-approach"
                          />
                        </div>
                        <div>
                          <Label htmlFor="website" className="text-sm font-medium">
                            Ссылка на ваш сайт или профиль в соцсетях <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="website"
                            value={partnerFormData.website}
                            onChange={(e) => setPartnerFormData(prev => ({ ...prev, website: e.target.value }))}
                            placeholder="https://"
                            className="mt-2"
                            data-testid="input-partner-website"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Section 3: Collaboration Questions */}
                    <div>
                      <h3 className="font-serif text-xl text-foreground mb-6">3. Вопросы о сотрудничестве</h3>
                      <div className="space-y-6">
                        <div>
                          <Label className="text-sm font-medium">
                            Готовы ли вы рассмотреть специальные условия для клиентов Aethel (заранее согласованный «партнёрский» тариф)? <span className="text-destructive">*</span>
                          </Label>
                          <RadioGroup
                            value={partnerFormData.specialConditions}
                            onValueChange={(value) => setPartnerFormData(prev => ({ ...prev, specialConditions: value }))}
                            className="mt-3 space-y-2"
                          >
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem value="yes" id="conditions-yes" data-testid="radio-conditions-yes" />
                              <Label htmlFor="conditions-yes" className="font-normal cursor-pointer">Да, готовы обсуждать</Label>
                            </div>
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem value="details" id="conditions-details" data-testid="radio-conditions-details" />
                              <Label htmlFor="conditions-details" className="font-normal cursor-pointer">Нужны подробности</Label>
                            </div>
                          </RadioGroup>
                        </div>
                        <div>
                          <Label className="text-sm font-medium">
                            Насколько для вас важен принцип неразглашения данных клиента? <span className="text-destructive">*</span>
                          </Label>
                          <RadioGroup
                            value={partnerFormData.confidentiality}
                            onValueChange={(value) => setPartnerFormData(prev => ({ ...prev, confidentiality: value }))}
                            className="mt-3 space-y-2"
                          >
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem value="fundamental" id="conf-fundamental" data-testid="radio-conf-fundamental" />
                              <Label htmlFor="conf-fundamental" className="font-normal cursor-pointer">Это основа профессиональной работы</Label>
                            </div>
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem value="contract" id="conf-contract" data-testid="radio-conf-contract" />
                              <Label htmlFor="conf-contract" className="font-normal cursor-pointer">Готовы соблюдать, если это прописано в договоре</Label>
                            </div>
                            <div className="flex items-center space-x-3">
                              <RadioGroupItem value="clarify" id="conf-clarify" data-testid="radio-conf-clarify" />
                              <Label htmlFor="conf-clarify" className="font-normal cursor-pointer">Нужны пояснения</Label>
                            </div>
                          </RadioGroup>
                        </div>
                      </div>
                    </div>

                    {/* Section 4: Completion */}
                    <div>
                      <h3 className="font-serif text-xl text-foreground mb-6">4. Завершение</h3>
                      <p className="text-muted-foreground mb-6">
                        Наши стартовые условия: 6 месяцев пробного периода без комиссий. После — индивидуальные условия.
                      </p>
                      <div className="flex items-start space-x-3">
                        <Checkbox
                          id="agreedToTerms"
                          checked={partnerFormData.agreedToTerms}
                          onCheckedChange={(checked) => setPartnerFormData(prev => ({ ...prev, agreedToTerms: checked === true }))}
                          data-testid="checkbox-partner-terms"
                        />
                        <Label htmlFor="agreedToTerms" className="font-normal cursor-pointer leading-relaxed">
                          Я ознакомлен(-а) с принципами сотрудничества Aethel и согласен(-на) на обработку данных. <span className="text-destructive">*</span>
                        </Label>
                      </div>
                    </div>

                    <div className="text-center pt-6">
                      <Button 
                        size="lg"
                        className="rounded-full px-10 py-6 text-sm uppercase tracking-widest"
                        disabled={
                          !partnerFormData.brandName ||
                          !partnerFormData.contactName ||
                          !partnerFormData.phone ||
                          !partnerFormData.email ||
                          !partnerFormData.direction ||
                          !partnerFormData.approach ||
                          !partnerFormData.website ||
                          !partnerFormData.specialConditions ||
                          !partnerFormData.confidentiality ||
                          !partnerFormData.agreedToTerms
                        }
                        onClick={async () => {
                          try {
                            const response = await fetch('/api/partner-application', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                contactName: `${partnerFormData.brandName} — ${partnerFormData.contactName}`,
                                email: partnerFormData.email,
                                phone: partnerFormData.phone,
                                telegram: partnerFormData.website,
                                businessDescription: partnerFormData.approach,
                                category: partnerFormData.direction,
                                whyPartner: `Спец. условия: ${partnerFormData.specialConditions}`,
                                uniqueValue: `Конфиденциальность: ${partnerFormData.confidentiality}`
                              })
                            });
                            
                            if (response.ok) {
                              setPartnerFormSubmitted(true);
                              toast({ title: "Заявка отправлена", description: "Мы свяжемся с вами в ближайшее время" });
                            } else {
                              const error = await response.json();
                              toast({ title: "Ошибка", description: error.message || "Не удалось отправить заявку", variant: "destructive" });
                            }
                          } catch (error) {
                            toast({ title: "Ошибка", description: "Не удалось отправить заявку", variant: "destructive" });
                          }
                        }}
                        data-testid="button-submit-partner-form"
                      >
                        Отправить заявку на рассмотрение
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Al Chemia Modal */}
      <Dialog open={showAlChemiaModal} onOpenChange={(open) => {
        setShowAlChemiaModal(open);
        if (!open) {
          setAlChemiaSubmitted(false);
          setAlChemiaEmail("");
          setAlChemiaAgeConfirm(false);
        }
      }}>
        <DialogContent className="max-w-xl p-0 overflow-hidden">
          <ScrollArea className="max-h-[80vh]">
            <div className="p-8">
              <div className="text-center mb-8">
                <h2 className="font-serif text-3xl tracking-wide mb-2">Al Chemia</h2>
                <p className="text-sm text-muted-foreground italic">
                  Место, где алхимия встреч становится искусством.
                </p>
              </div>

              {!alChemiaSubmitted ? (
                <>
                  <div className="space-y-6 text-sm text-muted-foreground leading-relaxed">
                    <p>
                      Этот раздел нашего каталога — особенный. Он посвящён тем историям, 
                      что пишутся на языке прикосновений, шёпота и взаимного открытия. 
                      Здесь собраны сценарии, превращающие интимное пространство в лабораторию чувств, 
                      где каждый элемент — ключ к новому уровню близости и глубины.
                    </p>
                    <p className="text-foreground font-medium">
                      В настоящее время раздел находится в процессе тщательной разработки 
                      и доступен исключительно для участников закрытого клуба «Al Chemia» (18+).
                    </p>
                  </div>

                  <Separator className="my-8" />

                  <div className="mb-6">
                    <h3 className="font-serif text-xl uppercase tracking-widest mb-4 text-center">Стать первым</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Путь в «Al Chemia» начинается с подписки. Оформив её сейчас, вы:
                    </p>
                    <ul className="space-y-3 text-sm text-muted-foreground">
                      <li className="flex gap-2">
                        <span className="text-primary">•</span>
                        Закрепите за собой приоритетный доступ к самым изысканным и сложным сценариям ещё до их публичного анонса.
                      </li>
                      <li className="flex gap-2">
                        <span className="text-primary">•</span>
                        Получите персональное уведомление в момент открытия раздела — одним из первых в мире.
                      </li>
                      <li className="flex gap-2">
                        <span className="text-primary">•</span>
                        Станете частью камерного сообщества, для которого близость — это не конечная точка, а бесконечное путешествие.
                      </li>
                    </ul>
                  </div>

                  <p className="text-sm text-muted-foreground mb-8 italic">
                    Подписка — это ваш билет в мир, где каждая деталь продумана до полутонов, 
                    а сценарии создаются не для всех, а только для тех, кто готов к диалогу на этом языке.
                  </p>

                  <Separator className="my-8" />

                  <div className="space-y-6">
                    <h3 className="font-serif text-lg uppercase tracking-widest text-center">
                      Оформить предварительную подписку
                    </h3>
                    
                    <div>
                      <Label htmlFor="alchemia-email" className="text-xs uppercase tracking-wider text-muted-foreground">
                        Ваш e-mail для уведомления о старте:
                      </Label>
                      <Input
                        id="alchemia-email"
                        type="email"
                        placeholder="email@example.com"
                        value={alChemiaEmail}
                        onChange={(e) => setAlChemiaEmail(e.target.value)}
                        className="mt-2"
                        data-testid="input-alchemia-email"
                      />
                    </div>

                    <div className="flex items-start gap-3">
                      <Checkbox
                        id="alchemia-age"
                        checked={alChemiaAgeConfirm}
                        onCheckedChange={(checked) => setAlChemiaAgeConfirm(checked === true)}
                        data-testid="checkbox-alchemia-age"
                      />
                      <Label htmlFor="alchemia-age" className="text-sm text-muted-foreground cursor-pointer leading-relaxed">
                        Я подтверждаю, что мне исполнилось 18 лет и я принимаю условия доступа.
                      </Label>
                    </div>

                    <Button
                      className="w-full rounded-full uppercase tracking-widest"
                      disabled={!alChemiaEmail || !alChemiaAgeConfirm}
                      onClick={() => {
                        setAlChemiaSubmitted(true);
                        toast({ 
                          title: "Заявка принята", 
                          description: "Ваш ключ принят. Ожидайте уведомления на указанный email." 
                        });
                      }}
                      data-testid="button-alchemia-submit"
                    >
                      ВОЙТИ В КЛУБ
                    </Button>
                  </div>

                  <Separator className="my-8" />

                  <p className="text-xs text-muted-foreground text-center italic">
                    «Al Chemia» — это не каталог. Это клуб. И двери в него открываются не сразу, 
                    а лишь тогда, когда ключ поворачивается в замке с тихим, уверенным щелчком.
                  </p>
                </>
              ) : (
                <div className="py-12 text-center">
                  <Key className="h-12 w-12 mx-auto mb-6 text-primary" />
                  <h3 className="font-serif text-2xl mb-4">Ваш ключ принят</h3>
                  <p className="text-muted-foreground">
                    Ожидайте уведомления на указанный email.
                  </p>
                  <Button
                    variant="outline"
                    className="mt-8 rounded-full"
                    onClick={() => setShowAlChemiaModal(false)}
                    data-testid="button-alchemia-close"
                  >
                    Закрыть
                  </Button>
                </div>
              )}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Contacts Modal */}
      <Dialog open={showContactsModal} onOpenChange={setShowContactsModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-center">
              Контакты
            </DialogTitle>
            <DialogDescription className="text-center pt-2">
              Выберите удобный способ связи
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <a 
              href="https://t.me/Aethel_Secret" 
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 p-4 rounded-lg border bg-card hover-elevate transition-all"
              data-testid="link-telegram-creator"
            >
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-[#0088cc]/10">
                <SiTelegram className="h-6 w-6 text-[#0088cc]" />
              </div>
              <div>
                <p className="font-medium">Telegram</p>
                <p className="text-sm text-muted-foreground">Напрямую к создательнице</p>
              </div>
            </a>
            <a 
              href="mailto:support@aethel.ru" 
              className="flex items-center gap-4 p-4 rounded-lg border bg-card hover-elevate transition-all"
              data-testid="link-email-support"
            >
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10">
                <Mail className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="font-medium">Email</p>
                <p className="text-sm text-muted-foreground">Техническая поддержка</p>
              </div>
            </a>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Story Detail Modal - 80% height */}
      <Dialog open={!!selectedStory} onOpenChange={(open) => !open && setSelectedStory(null)}>
        <DialogContent className="sm:max-w-lg min-h-[85vh] max-h-[95vh] overflow-auto" data-testid="modal-story-detail">
          {selectedStory && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    {selectedStory.mood}
                  </span>
                </div>
                <DialogTitle className="font-serif text-2xl">
                  {selectedStory.title}
                </DialogTitle>
                <div className="text-xl font-serif text-primary pt-2">
                  {selectedStory.price} ₽
                </div>
              </DialogHeader>
              <div className="py-4 space-y-4">
                {/* Description */}
                {selectedStory.description && (
                  <p className="text-foreground leading-relaxed">
                    {selectedStory.description}
                  </p>
                )}
                
                {/* What's included */}
                {(selectedStory as any).includedOptions && (selectedStory as any).includedOptions.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
                      Что входит
                    </h4>
                    <ul className="space-y-2">
                      {((selectedStory as any).includedOptions as string[]).map((option: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <span className="text-foreground">{option}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="pt-4 border-t">
                {!isAuthenticated ? (
                  <a href="/api/login" className="block w-full">
                    <Button
                      className="w-full"
                      size="lg"
                      data-testid="button-login-to-add-story"
                    >
                      ВОЙТИ И ОФОРМИТЬ
                    </Button>
                  </a>
                ) : (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => addStoryToCartMutation.mutate(selectedStory)}
                    disabled={addStoryToCartMutation.isPending}
                    data-testid="button-add-story-to-cart"
                  >
                    {addStoryToCartMutation.isPending ? "Добавление..." : "ОФОРМИТЬ"}
                  </Button>
                )}
                <p className="text-xs text-center text-muted-foreground mt-3">
                  Нельзя добавить одну и ту же позицию дважды
                </p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Inspiration Item Modal - 80% height */}
      <Dialog open={!!selectedInspiration} onOpenChange={(open) => !open && setSelectedInspiration(null)}>
        <DialogContent className="sm:max-w-lg min-h-[85vh] max-h-[95vh] overflow-y-auto">
          {selectedInspiration && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    Вдохновение
                  </span>
                </div>
                <DialogTitle className="font-serif text-2xl">
                  {selectedInspiration.title}
                </DialogTitle>
                <div className="text-sm text-muted-foreground pt-2">
                  {selectedInspiration.brand}
                </div>
                <div className="text-xl font-serif text-primary pt-2">
                  {selectedInspiration.price.toLocaleString('ru-RU')} ₽
                </div>
              </DialogHeader>
              <div className="py-4">
                <p className="text-foreground leading-relaxed">
                  Уникальный товар от нашего партнёра {selectedInspiration.brand}. 
                  Добавьте в корзину, чтобы включить в ваш романтический сюрприз.
                </p>
              </div>
              <div className="pt-4 border-t">
                {!isAuthenticated ? (
                  <a href="/api/login" className="block w-full">
                    <Button
                      className="w-full"
                      size="lg"
                      data-testid="button-login-to-add-inspiration"
                    >
                      ВОЙТИ И ОФОРМИТЬ
                    </Button>
                  </a>
                ) : (
                  <Button
                    className="w-full"
                    size="lg"
                    onClick={() => addInspirationToCartMutation.mutate(selectedInspiration)}
                    disabled={addInspirationToCartMutation.isPending}
                    data-testid="button-add-inspiration-to-cart"
                  >
                    {addInspirationToCartMutation.isPending ? "Добавление..." : "ОФОРМИТЬ"}
                  </Button>
                )}
                <p className="text-xs text-center text-muted-foreground mt-3">
                  Нельзя добавить одну и ту же позицию дважды
                </p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Story Detail Modal for Wishlist - Add to Favorites */}
      <Dialog open={!!selectedStoryForWishlist} onOpenChange={(open) => !open && setSelectedStoryForWishlist(null)}>
        <DialogContent className="sm:max-w-lg min-h-[85vh] max-h-[95vh] overflow-auto" data-testid="modal-story-wishlist">
          {selectedStoryForWishlist && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
                    {selectedStoryForWishlist.mood}
                  </span>
                </div>
                <DialogTitle className="font-serif text-2xl">
                  {selectedStoryForWishlist.title}
                </DialogTitle>
              </DialogHeader>
              <div className="py-4 space-y-4">
                {/* Description */}
                {selectedStoryForWishlist.description && (
                  <p className="text-foreground leading-relaxed">
                    {selectedStoryForWishlist.description}
                  </p>
                )}
                
                {/* What's included */}
                {(selectedStoryForWishlist as any).includedOptions && (selectedStoryForWishlist as any).includedOptions.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
                      Что входит
                    </h4>
                    <ul className="space-y-2">
                      {((selectedStoryForWishlist as any).includedOptions as string[]).map((option: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2">
                          <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                          <span className="text-foreground">{option}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="pt-4 border-t">
                {!isAuthenticated ? (
                  <a href="/api/login" className="block w-full">
                    <Button
                      className="w-full"
                      size="lg"
                      data-testid="button-login-to-favorite-story"
                    >
                      ВОЙТИ И СОХРАНИТЬ
                    </Button>
                  </a>
                ) : (
                  <Button
                    className="w-full"
                    size="lg"
                    variant={likedItems.has(`story-${selectedStoryForWishlist.id}`) ? "secondary" : "default"}
                    onClick={() => {
                      handleLikeItem(`story-${selectedStoryForWishlist.id}`, selectedStoryForWishlist.title, selectedStoryForWishlist.mood);
                      setSelectedStoryForWishlist(null);
                    }}
                    data-testid="button-add-story-to-favorites"
                  >
                    {likedItems.has(`story-${selectedStoryForWishlist.id}`) ? (
                      <>
                        <Heart className="h-5 w-5 mr-2 fill-current" />
                        УЖЕ В ИЗБРАННОМ
                      </>
                    ) : (
                      <>
                        <Heart className="h-5 w-5 mr-2" />
                        ДОБАВИТЬ В ИЗБРАННОЕ
                      </>
                    )}
                  </Button>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Footer - Diplomatic Missions */}
      <footer className="py-20 bg-card border-t">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-12 mb-16">
            {/* Brand */}
            <div>
              <div className="flex items-center gap-3 mb-6">
                <Heart className="h-5 w-5 text-primary fill-primary/20" />
                <span className="font-serif text-lg tracking-[0.25em] uppercase">Aethel</span>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Искусство романтических свиданий. 
                Элегантно. Конфиденциально. Без усилий.
              </p>
            </div>
            
            {/* For Press */}
            <div>
              <h4 className="font-serif text-sm uppercase tracking-widest mb-6">Для прессы</h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">Press Kit</a>
                </li>
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">Медиа-материалы</a>
                </li>
              </ul>
            </div>
            
            {/* For Partners */}
            <div>
              <h4 className="font-serif text-sm uppercase tracking-widest mb-6">Для партнёров</h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">Стать партнёром</a>
                </li>
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">Условия сотрудничества</a>
                </li>
              </ul>
            </div>
            
            {/* Privacy & Contact */}
            <div>
              <h4 className="font-serif text-sm uppercase tracking-widest mb-6">Безопасность</h4>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">Политика конфиденциальности</a>
                </li>
                <li>
                  <a href="#" className="hover:text-foreground transition-colors">Условия использования</a>
                </li>
              </ul>
            </div>
          </div>
          
          {/* Contact Form Link */}
          <div className="border-t pt-12 flex flex-col md:flex-row items-center justify-between gap-6">
            <p className="text-xs text-muted-foreground uppercase tracking-wider">
              2024 Aethel. Все права защищены.
            </p>
            
            <Button variant="outline" className="rounded-full gap-2">
              <MessageCircle className="h-4 w-4" />
              Связаться с нами
            </Button>
          </div>
        </div>
      </footer>
    </div>
  );
}
