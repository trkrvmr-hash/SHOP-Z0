import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, boolean, timestamp, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export * from "./models/auth";

// Enums
export const genderEnum = pgEnum("gender", ["male", "female"]);
export const userRoleEnum = pgEnum("user_role", ["patron", "recipient", "admin"]);
export const dateSessionStatusEnum = pgEnum("date_session_status", ["draft", "pending_payment", "paid", "preparing", "delivered", "completed", "cancelled"]);
export const experienceCategoryEnum = pgEnum("experience_category", ["dress", "flowers", "restaurant", "activity", "transport", "card"]);
export const fulfillmentStatusEnum = pgEnum("fulfillment_status", ["pending", "confirmed", "in_progress", "completed", "failed"]);
export const metalPreferenceEnum = pgEnum("metal_preference", ["gold", "silver", "costume"]);
export const notificationEventTypeEnum = pgEnum("notification_event_type", [
  "scenario_started",         // Партнёр начал создавать сценарий
  "order_in_transit",         // Бокс/письмо в пути (только организатору)
  "taxi_request_pending",     // Такси запрошено — ждёт подтверждения получателя
  "taxi_request_reminder",    // Напоминание о такси (SMS fallback после 5 мин)
  "date_followup",            // После свидания (на следующий день в 10:00)
  "security_settings_changed", // Изменения в настройках безопасности
  "inactivity_reengagement",  // Неактивность 45 дней — реактивация организатора
  "frequent_flowers_upsell",  // 3+ заказа с цветами за 4 месяца — upsell подписки
  "cart_abandoned_day1",      // Брошенный черновик — Push в 20:00 того же дня
  "cart_abandoned_day3",      // Брошенный черновик — Email на 3-й день
  "status_changed",           // Статус заказа изменился
  "courier_assigned",         // Назначен курьер
  "safety_feature_activated", // Активирована кнопка безопасности
  "wishlist_item_added",      // Добавлен элемент в вишлист
  "date_reminder",            // Напоминание о дате
  "delivery_started",         // Доставка началась
  "delivery_completed",       // Доставка завершена
  "partner_linked",           // Партнёр связан
  "review_requested",         // Запрос отзыва
  "payment_received",         // Платёж получен
]);
export const notificationChannelEnum = pgEnum("notification_channel", ["telegram"]);
export const notificationQueueStatusEnum = pgEnum("notification_queue_status", ["pending", "processing", "sent", "failed"]);
export const cartItemPhaseEnum = pgEnum("cart_item_phase", ["cart", "committed"]);

// User profiles - base table for both user types
export const userProfiles = pgTable("user_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  role: userRoleEnum("role").notNull().default("recipient"),
  gender: genderEnum("gender"),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  email: varchar("email"),
  emailVerified: boolean("email_verified").default(false),
  birthDate: timestamp("birth_date"),
  phone: varchar("phone"),
  avatarUrl: varchar("avatar_url"),
  profileCompleted: boolean("profile_completed").default(false),
  isAdmin: boolean("is_admin").default(false),
  isPartner: boolean("is_partner").default(false),
  isActive: boolean("is_active").default(true),
  // Telegram chat ID for notifications
  telegramChatId: varchar("telegram_chat_id"),
  // Global notification pause
  notificationsPaused: boolean("notifications_paused").default(false),
  notificationsPausedAt: timestamp("notifications_paused_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Recipient private data - encrypted sensitive info (sizes, addresses, preferences)
export const recipientProfiles = pgTable("recipient_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  // Subscription & billing
  subscriptionPlan: varchar("subscription_plan").default("free"),
  subscriptionStatus: varchar("subscription_status").default("inactive"),
  subscriptionRenewalDate: timestamp("subscription_renewal_date"),
  walletBalance: decimal("wallet_balance", { precision: 10, scale: 2 }).default("0"),
  // Clothing sizes
  dressSize: varchar("dress_size"),
  shoeSize: varchar("shoe_size"),
  height: varchar("height"),
  chestSize: varchar("chest_size"),
  waistSize: varchar("waist_size"),
  hipSize: varchar("hip_size"),
  wristSize: varchar("wrist_size"),
  // Ring sizes - stored as JSON array of {finger, hand, size}
  ringSizes: jsonb("ring_sizes").$type<Array<{finger: string, hand: string, size: string}>>(),
  // Preferences
  favoriteColors: text("favorite_colors").array(),
  clothingColorPreferences: text("clothing_color_preferences").array(),
  metalPreference: metalPreferenceEnum("metal_preference"),
  allergies: text("allergies"),
  dietaryRestrictions: text("dietary_restrictions"),
  flowerPreferences: text("flower_preferences"),
  favoriteFlowers: text("favorite_flowers").array(),
  dislikes: text("dislikes"),
  // Delivery addresses (structured)
  homeCity: varchar("home_city"),
  homeStreet: varchar("home_street"),
  homeBuilding: varchar("home_building"),
  homeFloor: varchar("home_floor"),
  homeApartment: varchar("home_apartment"),
  homeAddress: text("home_address"), // Legacy field
  workCity: varchar("work_city"),
  workStreet: varchar("work_street"),
  workBuilding: varchar("work_building"),
  workFloor: varchar("work_floor"),
  workApartment: varchar("work_apartment"),
  workAddress: text("work_address"), // Legacy field
  preferredDeliveryAddress: varchar("preferred_delivery_address").default("home"),
  // Privacy controls
  acceptingSurprises: boolean("accepting_surprises").default(true),
  requireApproval: boolean("require_approval").default(false),
  // Settings
  privacySettings: jsonb("privacy_settings").$type<{ showSizes: boolean; showAddress: boolean; showWishlist: boolean; showName: boolean; showPhone: boolean; showPreferences: boolean }>(),
  notificationSettings: jsonb("notification_settings").$type<{ email: boolean; sms: boolean; push: boolean }>(),
  linkedTaxiServices: text("linked_taxi_services").array(),
  // Linked patrons (who can send surprises)
  linkedPatronIds: text("linked_patron_ids").array(),
  linkedPatronCode: varchar("linked_patron_code"),
  shareCode: varchar("share_code").unique(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Patron profiles - additional data for those who send surprises
export const patronProfiles = pgTable("patron_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  // Subscription & billing
  subscriptionPlan: varchar("subscription_plan").default("free"),
  subscriptionStatus: varchar("subscription_status").default("inactive"),
  subscriptionRenewalDate: timestamp("subscription_renewal_date"),
  walletBalance: decimal("wallet_balance", { precision: 10, scale: 2 }).default("0"),
  billingAddress: text("billing_address"),
  billingCity: varchar("billing_city"),
  // Sizing info
  clothingSize: varchar("clothing_size"),
  chestSize: varchar("chest_size"),
  waistSize: varchar("waist_size"),
  hipSize: varchar("hip_size"),
  wristSize: varchar("wrist_size"),
  shoeSize: varchar("shoe_size"),
  // Addresses
  homeCity: varchar("home_city"),
  homeStreet: varchar("home_street"),
  homeBuilding: varchar("home_building"),
  homeFloor: varchar("home_floor"),
  homeApartment: varchar("home_apartment"),
  workCity: varchar("work_city"),
  workStreet: varchar("work_street"),
  workBuilding: varchar("work_building"),
  workFloor: varchar("work_floor"),
  workApartment: varchar("work_apartment"),
  // Preferences (patron can also have preferences for themselves)
  allergies: text("allergies"),
  favoriteFlowers: text("favorite_flowers").array(),
  clothingColorPreferences: text("clothing_color_preferences").array(),
  metalPreference: metalPreferenceEnum("metal_preference"),
  // Settings
  privacySettings: jsonb("privacy_settings").$type<{ showSizes: boolean; showAddress: boolean }>(),
  notificationSettings: jsonb("notification_settings").$type<{ email: boolean; sms: boolean; push: boolean }>(),
  linkedTaxiServices: text("linked_taxi_services").array(),
  // Linked recipients
  linkedRecipientIds: text("linked_recipient_ids").array(),
  linkedRecipientCode: varchar("linked_recipient_code"),
  totalSpent: decimal("total_spent", { precision: 10, scale: 2 }).default("0"),
  dateCount: integer("date_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Wishlist items for recipients
export const wishlistItems = pgTable("wishlist_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  title: varchar("title").notNull(),
  description: text("description"),
  category: experienceCategoryEnum("category"),
  externalUrl: varchar("external_url"),
  imageUrl: varchar("image_url"),
  priority: integer("priority").default(0),
  isPublic: boolean("is_public").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Experience options - curated items patrons can select
export const experienceOptions = pgTable("experience_options", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  category: experienceCategoryEnum("category").notNull(),
  name: varchar("name").notNull(),
  description: text("description"),
  imageUrl: varchar("image_url"),
  images: text("images").array(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  // Partner info
  partnerId: varchar("partner_id"),
  partnerName: varchar("partner_name"),
  // Requirements
  requiresSize: boolean("requires_size").default(false),
  requiresAddress: boolean("requires_address").default(false),
  // Availability
  isActive: boolean("is_active").default(true),
  isFeatured: boolean("is_featured").default(false),
  availableCities: text("available_cities").array(),
  // Metadata
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Date templates - pre-made date packages
export const dateTemplates = pgTable("date_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  imageUrl: varchar("image_url"),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }).notNull(),
  // What's included - text list (like includedOptions in scenarios)
  includedItems: text("included_items").array(),
  // Available clothing sizes (XS, S, M, L, XL, XXL, etc.)
  availableSizes: text("available_sizes").array(),
  // Available shoe sizes (35-42, etc.)
  availableShoeSizes: text("available_shoe_sizes").array(),
  // Included option categories
  includedCategories: text("included_categories").array(),
  // Pre-selected options (can be customized)
  defaultOptionIds: text("default_option_ids").array(),
  isActive: boolean("is_active").default(true),
  isFeatured: boolean("is_featured").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Date sessions - active checkout/order flow
export const dateSessions = pgTable("date_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patronId: varchar("patron_id").notNull(),
  recipientId: varchar("recipient_id"),
  status: dateSessionStatusEnum("status").notNull().default("draft"),
  // Template used (if any)
  templateId: varchar("template_id"),
  // Scheduling
  scheduledDate: timestamp("scheduled_date"),
  deliveryTime: varchar("delivery_time"),
  // Pricing
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).default("0"),
  serviceFee: decimal("service_fee", { precision: 10, scale: 2 }).default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).default("0"),
  // Personal message
  personalMessage: text("personal_message"),
  cardDesign: varchar("card_design"),
  // Payment
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  paidAt: timestamp("paid_at"),
  // Delivery (recipient address is fetched at fulfillment, not stored here for privacy)
  deliveryCity: varchar("delivery_city"),
  deliveryAddressType: varchar("delivery_address_type").default("home"),
  // Taxi option
  includeTaxi: boolean("include_taxi").default(false),
  taxiPickupTime: varchar("taxi_pickup_time"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Date session options - items selected for a date
export const dateSessionOptions = pgTable("date_session_options", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  optionId: varchar("option_id").notNull(),
  quantity: integer("quantity").default(1),
  priceAtSelection: decimal("price_at_selection", { precision: 10, scale: 2 }).notNull(),
  // Cart phase: "cart" = in shopping cart, "committed" = finalized for checkout
  phase: cartItemPhaseEnum("phase").notNull().default("cart"),
  // Customizations
  customizations: jsonb("customizations"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Fulfillment tracking - per-option delivery/execution status
export const fulfillmentItems = pgTable("fulfillment_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  sessionOptionId: varchar("session_option_id").notNull(),
  status: fulfillmentStatusEnum("status").notNull().default("pending"),
  // Partner handling
  partnerId: varchar("partner_id"),
  partnerOrderId: varchar("partner_order_id"),
  // Tracking
  trackingNumber: varchar("tracking_number"),
  estimatedDelivery: timestamp("estimated_delivery"),
  actualDelivery: timestamp("actual_delivery"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Notifications
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  type: varchar("type").notNull(),
  title: varchar("title").notNull(),
  message: text("message"),
  // Link to related entity
  relatedSessionId: varchar("related_session_id"),
  // Status
  isRead: boolean("is_read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Patron saved items - for inspiration library
export const patronSavedItems = pgTable("patron_saved_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patronId: varchar("patron_id").notNull(),
  type: varchar("type").notNull(), // "template", "option", "draft", "curator"
  referenceId: varchar("reference_id"),
  title: varchar("title").notNull(),
  description: text("description"),
  previewImageUrl: varchar("preview_image_url"),
  notes: text("notes"),
  tags: text("tags").array(),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Recipient saved items - for inspiration library
export const recipientSavedItems = pgTable("recipient_saved_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  recipientId: varchar("recipient_id").notNull(),
  type: varchar("type").notNull(), // "template", "option", "draft", "curator"
  referenceId: varchar("reference_id"),
  title: varchar("title").notNull(),
  description: text("description"),
  previewImageUrl: varchar("preview_image_url"),
  notes: text("notes"),
  tags: text("tags").array(),
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Recipient shared insights - what recipient shares with patron
export const recipientSharedInsights = pgTable("recipient_shared_insights", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  recipientId: varchar("recipient_id").notNull(),
  patronId: varchar("patron_id").notNull(),
  triggers: text("triggers").array(), // "любит сюрпризы в понедельник", etc.
  feedback: text("feedback"),
  lastUpdated: timestamp("last_updated").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Taxi requests - safety feature for recipients
export const taxiRequests = pgTable("taxi_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  recipientId: varchar("recipient_id").notNull(),
  status: varchar("status").notNull().default("available"),
  // Pickup details (fetched from recipient profile)
  pickupAddress: text("pickup_address"),
  pickupCity: varchar("pickup_city"),
  // Confirmed by recipient
  confirmedAt: timestamp("confirmed_at"),
  pickupTime: timestamp("pickup_time"),
  // Partner tracking
  partnerOrderId: varchar("partner_order_id"),
  driverInfo: jsonb("driver_info"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Partner blacklist - blocked partners cannot organize surprises
export const partnerBlacklist = pgTable("partner_blacklist", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ownerId: varchar("owner_id").notNull(),
  blockedPartnerCode: varchar("blocked_partner_code").notNull(),
  blockedPartnerId: varchar("blocked_partner_id"),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Session reviews - feedback on completed surprises
export const sessionReviews = pgTable("session_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull().unique(),
  reviewerId: varchar("reviewer_id").notNull(),
  reviewerRole: userRoleEnum("reviewer_role").notNull(),
  rating: integer("rating").notNull(),
  title: varchar("title"),
  body: text("body"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// User notification preferences - per event type channel settings
export const userNotificationPreferences = pgTable("user_notification_preferences", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  eventType: notificationEventTypeEnum("event_type").notNull(),
  // Telegram notifications enabled for this event
  telegramEnabled: boolean("telegram_enabled").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Notification queue - tasks waiting to be sent
export const notificationQueue = pgTable("notification_queue", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  eventType: notificationEventTypeEnum("event_type").notNull(),
  channel: notificationChannelEnum("channel").notNull().default("telegram"),
  status: notificationQueueStatusEnum("status").notNull().default("pending"),
  // Content
  subject: varchar("subject"),
  body: text("body").notNull(),
  // Telegram recipient info
  telegramChatId: varchar("telegram_chat_id"),
  // Related entities for context
  relatedSessionId: varchar("related_session_id"),
  relatedEntityId: varchar("related_entity_id"),
  // Retry tracking
  attempts: integer("attempts").default(0),
  lastAttemptAt: timestamp("last_attempt_at"),
  errorMessage: text("error_message"),
  // Timestamps
  scheduledFor: timestamp("scheduled_for"),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notification log - history of all sent notifications
export const notificationLog = pgTable("notification_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  eventType: notificationEventTypeEnum("event_type").notNull(),
  channel: notificationChannelEnum("channel").notNull(),
  // Delivery status
  status: varchar("status").notNull(), // "success", "failed", "bounced"
  // Content (for audit)
  subject: varchar("subject"),
  bodySummary: varchar("body_summary"), // First 200 chars for audit
  // Recipient info (masked for privacy)
  recipientMasked: varchar("recipient_masked"), // e.g., "u***@mail.com"
  // Related entities
  relatedSessionId: varchar("related_session_id"),
  relatedEntityId: varchar("related_entity_id"),
  // Error info if failed
  errorCode: varchar("error_code"),
  errorMessage: text("error_message"),
  // External provider tracking
  providerMessageId: varchar("provider_message_id"),
  // Timestamps
  sentAt: timestamp("sent_at").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Notification templates - message templates for different events
export const notificationTemplates = pgTable("notification_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  eventType: notificationEventTypeEnum("event_type").notNull(),
  channel: notificationChannelEnum("channel").notNull(),
  // Template content
  subjectTemplate: varchar("subject_template"), // For email
  bodyTemplate: text("body_template").notNull(),
  // Template variables - list of allowed placeholders
  availableVariables: text("available_variables").array(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Site content - editable texts for admin
export const siteContent = pgTable("site_content", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: varchar("key").notNull().unique(), // e.g., "hero_title", "faq_1_question"
  title: varchar("title"), // For admin UI
  content: text("content").notNull(),
  section: varchar("section").notNull(), // "hero", "faq", "about", "partnership"
  isActive: boolean("is_active").default(true),
  updatedBy: varchar("updated_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Banners - promotional blocks
export const banners = pgTable("banners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  subtitle: text("subtitle"),
  imageUrl: varchar("image_url"),
  linkUrl: varchar("link_url"),
  buttonText: varchar("button_text"),
  position: varchar("position").notNull(), // "hero", "promo", "footer"
  displayOrder: integer("display_order").default(0),
  isActive: boolean("is_active").default(true),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Scenario Categories - manageable category names
export const scenarioCategories = pgTable("scenario_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  slug: varchar("slug").notNull().unique(),
  description: text("description"),
  displayOrder: integer("display_order").default(0),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Scenarios - pre-made date experiences with tags
export const scenarios = pgTable("scenarios", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  shortDescription: varchar("short_description"),
  imageUrl: varchar("image_url"),
  images: text("images").array(),
  categoryId: varchar("category_id"), // Reference to scenarioCategories
  minPrice: decimal("min_price", { precision: 10, scale: 2 }),
  maxPrice: decimal("max_price", { precision: 10, scale: 2 }),
  tags: text("tags").array(), // ["Приключение", "Роскошь", "Романтика"]
  includedOptions: text("included_options").array(),
  duration: varchar("duration"), // "3 часа", "весь вечер"
  city: varchar("city"),
  isActive: boolean("is_active").default(true),
  isTemporarilyUnavailable: boolean("is_temporarily_unavailable").default(false),
  isFeatured: boolean("is_featured").default(false),
  displayOrder: integer("display_order").default(0),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Partners - companies we work with
export const partners = pgTable("partners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  description: text("description"),
  logoUrl: varchar("logo_url"),
  websiteUrl: varchar("website_url"),
  category: varchar("category"), // "restaurant", "florist", "transport", etc.
  isActive: boolean("is_active").default(true),
  displayOrder: integer("display_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Published stories - anonymized reviews for social proof
export const publishedStories = pgTable("published_stories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  reviewId: varchar("review_id"), // Link to original review
  title: varchar("title").notNull(),
  excerpt: text("excerpt"),
  quote: text("quote"),
  imageUrl: varchar("image_url"),
  authorName: varchar("author_name"), // Anonymized: "Алексей М."
  city: varchar("city"),
  rating: integer("rating"),
  tags: text("tags").array(),
  isActive: boolean("is_active").default(false), // Requires moderation
  isFeatured: boolean("is_featured").default(false),
  displayOrder: integer("display_order").default(0),
  moderatedBy: varchar("moderated_by"),
  moderatedAt: timestamp("moderated_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Admin order comments - internal notes on orders
export const adminOrderComments = pgTable("admin_order_comments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").notNull(),
  authorId: varchar("author_id").notNull(),
  content: text("content").notNull(),
  isInternal: boolean("is_internal").default(true), // Not visible to user
  createdAt: timestamp("created_at").defaultNow(),
});

// Support tickets
export const supportTickets = pgTable("support_tickets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  subject: varchar("subject").notNull(),
  status: varchar("status").notNull().default("open"), // "open", "in_progress", "resolved", "closed"
  priority: varchar("priority").default("normal"), // "low", "normal", "high", "urgent"
  relatedSessionId: varchar("related_session_id"),
  assignedTo: varchar("assigned_to"),
  resolvedAt: timestamp("resolved_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Support ticket messages
export const supportTicketMessages = pgTable("support_ticket_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticketId: varchar("ticket_id").notNull(),
  authorId: varchar("author_id").notNull(),
  isAdmin: boolean("is_admin").default(false),
  content: text("content").notNull(),
  attachments: text("attachments").array(),
  createdAt: timestamp("created_at").defaultNow(),
});

// SOS taxi requests - emergency taxi for recipients (separate from date session taxis)
export const sosTaxiRequests = pgTable("sos_taxi_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  recipientId: varchar("recipient_id").notNull(),
  status: varchar("status").notNull().default("requested"),
  pickupAddress: text("pickup_address"),
  pickupCity: varchar("pickup_city"),
  destinationAddress: text("destination_address"),
  partnerOrderId: varchar("partner_order_id"),
  driverInfo: jsonb("driver_info"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Partner Shop Profiles - detailed info for partners (users with isPartner=true)
export const partnerShopProfiles = pgTable("partner_shop_profiles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(),
  shopName: varchar("shop_name").notNull(),
  description: text("description"),
  logoUrl: varchar("logo_url"),
  contactEmail: varchar("contact_email"),
  contactPhone: varchar("contact_phone"),
  websiteUrl: varchar("website_url"),
  socialLinks: jsonb("social_links").$type<{ telegram?: string; instagram?: string; vk?: string }>(),
  category: varchar("category"),
  bankName: varchar("bank_name"),
  bankBik: varchar("bank_bik"),
  bankAccount: varchar("bank_account"),
  bankCorrespondentAccount: varchar("bank_correspondent_account"),
  inn: varchar("inn"),
  kpp: varchar("kpp"),
  legalName: varchar("legal_name"),
  legalAddress: text("legal_address"),
  notificationSettings: jsonb("notification_settings").$type<{ telegram: boolean; email: boolean; newOrders: boolean; reviews: boolean; payouts: boolean }>(),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 2 }).default("15.00"),
  isVerified: boolean("is_verified").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Partner Orders - orders fulfilled by partners
export const partnerOrders = pgTable("partner_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull(),
  dateSessionId: varchar("date_session_id"),
  productId: varchar("product_id"),
  productName: varchar("product_name").notNull(),
  quantity: integer("quantity").default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  commissionAmount: decimal("commission_amount", { precision: 10, scale: 2 }).default("0"),
  partnerEarnings: decimal("partner_earnings", { precision: 10, scale: 2 }).default("0"),
  status: varchar("status").notNull().default("new"),
  customerName: varchar("customer_name"),
  customerPhone: varchar("customer_phone"),
  customerNotes: text("customer_notes"),
  deliveryAddress: text("delivery_address"),
  deliveryDate: timestamp("delivery_date"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Partner Finance Transactions - earnings and payouts
export const partnerFinanceTransactions = pgTable("partner_finance_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull(),
  type: varchar("type").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  orderId: varchar("order_id"),
  description: text("description"),
  status: varchar("status").notNull().default("completed"),
  payoutDetails: jsonb("payout_details"),
  processedAt: timestamp("processed_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Partner Product Reviews - reviews on partner products
export const partnerProductReviews = pgTable("partner_product_reviews", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull(),
  productId: varchar("product_id"),
  orderId: varchar("order_id"),
  authorId: varchar("author_id").notNull(),
  authorName: varchar("author_name"),
  isAnonymous: boolean("is_anonymous").default(false),
  rating: integer("rating").notNull(),
  reviewText: text("review_text"),
  partnerResponse: text("partner_response"),
  partnerRespondedAt: timestamp("partner_responded_at"),
  isPublished: boolean("is_published").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const userProfilesRelations = relations(userProfiles, ({ one }) => ({
  recipientProfile: one(recipientProfiles, {
    fields: [userProfiles.userId],
    references: [recipientProfiles.userId],
  }),
  patronProfile: one(patronProfiles, {
    fields: [userProfiles.userId],
    references: [patronProfiles.userId],
  }),
}));

export const dateSessionsRelations = relations(dateSessions, ({ many, one }) => ({
  options: many(dateSessionOptions),
  fulfillmentItems: many(fulfillmentItems),
  template: one(dateTemplates, {
    fields: [dateSessions.templateId],
    references: [dateTemplates.id],
  }),
}));

export const dateSessionOptionsRelations = relations(dateSessionOptions, ({ one }) => ({
  session: one(dateSessions, {
    fields: [dateSessionOptions.sessionId],
    references: [dateSessions.id],
  }),
  option: one(experienceOptions, {
    fields: [dateSessionOptions.optionId],
    references: [experienceOptions.id],
  }),
}));

// Insert schemas
export const insertUserProfileSchema = createInsertSchema(userProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertRecipientProfileSchema = createInsertSchema(recipientProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPatronProfileSchema = createInsertSchema(patronProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertWishlistItemSchema = createInsertSchema(wishlistItems).omit({ id: true, createdAt: true });
export const insertExperienceOptionSchema = createInsertSchema(experienceOptions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertDateTemplateSchema = createInsertSchema(dateTemplates).omit({ id: true, createdAt: true });
export const insertDateSessionSchema = createInsertSchema(dateSessions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertDateSessionOptionSchema = createInsertSchema(dateSessionOptions).omit({ id: true, createdAt: true });
export const insertFulfillmentItemSchema = createInsertSchema(fulfillmentItems).omit({ id: true, createdAt: true, updatedAt: true });
export const insertNotificationSchema = createInsertSchema(notifications).omit({ id: true, createdAt: true });
export const insertTaxiRequestSchema = createInsertSchema(taxiRequests).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPatronSavedItemSchema = createInsertSchema(patronSavedItems).omit({ id: true, createdAt: true, updatedAt: true });
export const insertRecipientSavedItemSchema = createInsertSchema(recipientSavedItems).omit({ id: true, createdAt: true, updatedAt: true });
export const insertRecipientSharedInsightSchema = createInsertSchema(recipientSharedInsights).omit({ id: true, createdAt: true });
export const insertPartnerBlacklistSchema = createInsertSchema(partnerBlacklist).omit({ id: true, createdAt: true });
export const insertSessionReviewSchema = createInsertSchema(sessionReviews).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSosTaxiRequestSchema = createInsertSchema(sosTaxiRequests).omit({ id: true, createdAt: true, updatedAt: true });
export const insertUserNotificationPreferenceSchema = createInsertSchema(userNotificationPreferences).omit({ id: true, createdAt: true, updatedAt: true });
export const insertNotificationQueueSchema = createInsertSchema(notificationQueue).omit({ id: true, createdAt: true });
export const insertNotificationLogSchema = createInsertSchema(notificationLog).omit({ id: true, createdAt: true });
export const insertNotificationTemplateSchema = createInsertSchema(notificationTemplates).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSiteContentSchema = createInsertSchema(siteContent).omit({ id: true, createdAt: true, updatedAt: true });
export const insertBannerSchema = createInsertSchema(banners).omit({ id: true, createdAt: true, updatedAt: true });
export const insertScenarioCategorySchema = createInsertSchema(scenarioCategories).omit({ id: true, createdAt: true, updatedAt: true });
export const insertScenarioSchema = createInsertSchema(scenarios).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPartnerSchema = createInsertSchema(partners).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPublishedStorySchema = createInsertSchema(publishedStories).omit({ id: true, createdAt: true, updatedAt: true });
export const insertAdminOrderCommentSchema = createInsertSchema(adminOrderComments).omit({ id: true, createdAt: true });
export const insertSupportTicketSchema = createInsertSchema(supportTickets).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSupportTicketMessageSchema = createInsertSchema(supportTicketMessages).omit({ id: true, createdAt: true });
export const insertPartnerShopProfileSchema = createInsertSchema(partnerShopProfiles).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPartnerOrderSchema = createInsertSchema(partnerOrders).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPartnerFinanceTransactionSchema = createInsertSchema(partnerFinanceTransactions).omit({ id: true, createdAt: true });
export const insertPartnerProductReviewSchema = createInsertSchema(partnerProductReviews).omit({ id: true, createdAt: true, updatedAt: true });

// Types
export type InsertUserProfile = z.infer<typeof insertUserProfileSchema>;
export type UserProfile = typeof userProfiles.$inferSelect;
export type InsertRecipientProfile = z.infer<typeof insertRecipientProfileSchema>;
export type RecipientProfile = typeof recipientProfiles.$inferSelect;
export type InsertPatronProfile = z.infer<typeof insertPatronProfileSchema>;
export type PatronProfile = typeof patronProfiles.$inferSelect;
export type InsertWishlistItem = z.infer<typeof insertWishlistItemSchema>;
export type WishlistItem = typeof wishlistItems.$inferSelect;
export type InsertExperienceOption = z.infer<typeof insertExperienceOptionSchema>;
export type ExperienceOption = typeof experienceOptions.$inferSelect;
export type InsertDateTemplate = z.infer<typeof insertDateTemplateSchema>;
export type DateTemplate = typeof dateTemplates.$inferSelect;
export type InsertDateSession = z.infer<typeof insertDateSessionSchema>;
export type DateSession = typeof dateSessions.$inferSelect;
export type InsertDateSessionOption = z.infer<typeof insertDateSessionOptionSchema>;
export type DateSessionOption = typeof dateSessionOptions.$inferSelect;
export type InsertFulfillmentItem = z.infer<typeof insertFulfillmentItemSchema>;
export type FulfillmentItem = typeof fulfillmentItems.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertTaxiRequest = z.infer<typeof insertTaxiRequestSchema>;
export type TaxiRequest = typeof taxiRequests.$inferSelect;
export type InsertPatronSavedItem = z.infer<typeof insertPatronSavedItemSchema>;
export type PatronSavedItem = typeof patronSavedItems.$inferSelect;
export type InsertRecipientSavedItem = z.infer<typeof insertRecipientSavedItemSchema>;
export type RecipientSavedItem = typeof recipientSavedItems.$inferSelect;
export type InsertRecipientSharedInsight = z.infer<typeof insertRecipientSharedInsightSchema>;
export type RecipientSharedInsight = typeof recipientSharedInsights.$inferSelect;
export type InsertPartnerBlacklist = z.infer<typeof insertPartnerBlacklistSchema>;
export type PartnerBlacklist = typeof partnerBlacklist.$inferSelect;
export type InsertSessionReview = z.infer<typeof insertSessionReviewSchema>;
export type SessionReview = typeof sessionReviews.$inferSelect;
export type InsertSosTaxiRequest = z.infer<typeof insertSosTaxiRequestSchema>;
export type SosTaxiRequest = typeof sosTaxiRequests.$inferSelect;
export type InsertUserNotificationPreference = z.infer<typeof insertUserNotificationPreferenceSchema>;
export type UserNotificationPreference = typeof userNotificationPreferences.$inferSelect;
export type InsertNotificationQueue = z.infer<typeof insertNotificationQueueSchema>;
export type NotificationQueueItem = typeof notificationQueue.$inferSelect;
export type InsertNotificationLog = z.infer<typeof insertNotificationLogSchema>;
export type NotificationLogEntry = typeof notificationLog.$inferSelect;
export type InsertNotificationTemplate = z.infer<typeof insertNotificationTemplateSchema>;
export type NotificationTemplate = typeof notificationTemplates.$inferSelect;
export type InsertSiteContent = z.infer<typeof insertSiteContentSchema>;
export type SiteContent = typeof siteContent.$inferSelect;
export type InsertBanner = z.infer<typeof insertBannerSchema>;
export type Banner = typeof banners.$inferSelect;
export type InsertScenarioCategory = z.infer<typeof insertScenarioCategorySchema>;
export type ScenarioCategory = typeof scenarioCategories.$inferSelect;
export type InsertScenario = z.infer<typeof insertScenarioSchema>;
export type Scenario = typeof scenarios.$inferSelect;
export type InsertPartner = z.infer<typeof insertPartnerSchema>;
export type Partner = typeof partners.$inferSelect;
export type InsertPublishedStory = z.infer<typeof insertPublishedStorySchema>;
export type PublishedStory = typeof publishedStories.$inferSelect;
export type InsertAdminOrderComment = z.infer<typeof insertAdminOrderCommentSchema>;
export type AdminOrderComment = typeof adminOrderComments.$inferSelect;
export type InsertSupportTicket = z.infer<typeof insertSupportTicketSchema>;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type InsertSupportTicketMessage = z.infer<typeof insertSupportTicketMessageSchema>;
export type SupportTicketMessage = typeof supportTicketMessages.$inferSelect;
export type InsertPartnerShopProfile = z.infer<typeof insertPartnerShopProfileSchema>;
export type PartnerShopProfile = typeof partnerShopProfiles.$inferSelect;
export type InsertPartnerOrder = z.infer<typeof insertPartnerOrderSchema>;
export type PartnerOrder = typeof partnerOrders.$inferSelect;
export type InsertPartnerFinanceTransaction = z.infer<typeof insertPartnerFinanceTransactionSchema>;
export type PartnerFinanceTransaction = typeof partnerFinanceTransactions.$inferSelect;
export type InsertPartnerProductReview = z.infer<typeof insertPartnerProductReviewSchema>;
export type PartnerProductReview = typeof partnerProductReviews.$inferSelect;

// Event types for notifications
export type NotificationEventType = 
  | "scenario_started"
  | "order_in_transit"
  | "taxi_request_pending"
  | "taxi_request_reminder"
  | "date_followup"
  | "security_settings_changed"
  | "inactivity_reengagement"
  | "frequent_flowers_upsell"
  | "cart_abandoned_day1"
  | "cart_abandoned_day3"
  | "status_changed"
  | "courier_assigned"
  | "safety_feature_activated"
  | "wishlist_item_added"
  | "date_reminder"
  | "delivery_started"
  | "delivery_completed"
  | "partner_linked"
  | "review_requested"
  | "payment_received";

export type NotificationChannel = "email" | "sms";

// Extended types for frontend
export type DateSessionWithOptions = DateSession & { 
  options: (DateSessionOption & { option: ExperienceOption })[];
};
export type RecipientPublicProfile = Pick<RecipientProfile, 'id' | 'userId' | 'favoriteColors' | 'flowerPreferences' | 'acceptingSurprises'>;
