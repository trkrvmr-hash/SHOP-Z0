import { 
  users, userProfiles, recipientProfiles, patronProfiles, wishlistItems,
  experienceOptions, dateTemplates, dateSessions, dateSessionOptions,
  fulfillmentItems, notifications, taxiRequests, patronSavedItems, recipientSavedItems,
  partnerBlacklist, sessionReviews, sosTaxiRequests,
  siteContent, banners, scenarios, scenarioCategories, publishedStories, supportTickets, adminOrderComments, partners,
  partnerShopProfiles, partnerOrders, partnerFinanceTransactions, partnerProductReviews,
  type User, type UpsertUser, type UserProfile, type InsertUserProfile,
  type RecipientProfile, type InsertRecipientProfile,
  type PatronProfile, type InsertPatronProfile,
  type WishlistItem, type InsertWishlistItem,
  type ExperienceOption, type InsertExperienceOption,
  type DateTemplate, type InsertDateTemplate,
  type DateSession, type InsertDateSession,
  type DateSessionOption, type InsertDateSessionOption,
  type FulfillmentItem, type InsertFulfillmentItem,
  type Notification, type InsertNotification,
  type TaxiRequest, type InsertTaxiRequest,
  type PatronSavedItem, type InsertPatronSavedItem,
  type RecipientSavedItem, type InsertRecipientSavedItem,
  type PartnerBlacklist, type InsertPartnerBlacklist,
  type SessionReview, type InsertSessionReview,
  type SosTaxiRequest, type InsertSosTaxiRequest,
  type SiteContent, type Banner, type Scenario, type InsertScenario, type ScenarioCategory, type InsertScenarioCategory, type PublishedStory, type SupportTicket,
  type Partner, type InsertPartner,
  type PartnerShopProfile, type InsertPartnerShopProfile,
  type PartnerOrder, type InsertPartnerOrder,
  type PartnerFinanceTransaction, type InsertPartnerFinanceTransaction,
  type PartnerProductReview, type InsertPartnerProductReview,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, inArray, gte, lt, gt, asc, sql, isNull } from "drizzle-orm";

export interface IStorage {
  // Users (from auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // User Profiles
  getProfile(userId: string): Promise<UserProfile | undefined>;
  getProfileByEmail(email: string): Promise<UserProfile | undefined>;
  getAllAdmins(): Promise<UserProfile[]>;
  createProfile(profile: InsertUserProfile): Promise<UserProfile>;
  updateProfile(userId: string, data: Partial<InsertUserProfile>): Promise<UserProfile | undefined>;
  setAdminStatus(userId: string, isAdmin: boolean): Promise<UserProfile | undefined>;
  
  // Recipient Profiles
  getRecipientProfile(userId: string): Promise<RecipientProfile | undefined>;
  getRecipientByShareCode(code: string): Promise<RecipientProfile | undefined>;
  createRecipientProfile(profile: InsertRecipientProfile, email?: string, phone?: string): Promise<RecipientProfile>;
  updateRecipientProfile(userId: string, data: Partial<InsertRecipientProfile>): Promise<RecipientProfile | undefined>;
  
  // Patron Profiles
  getPatronProfile(userId: string): Promise<PatronProfile | undefined>;
  createPatronProfile(profile: InsertPatronProfile): Promise<PatronProfile>;
  updatePatronProfile(userId: string, data: Partial<InsertPatronProfile>): Promise<PatronProfile | undefined>;
  
  // Wishlist
  getWishlistItems(userId: string): Promise<WishlistItem[]>;
  getPublicWishlistItems(userId: string): Promise<WishlistItem[]>;
  createWishlistItem(item: InsertWishlistItem): Promise<WishlistItem>;
  deleteWishlistItem(id: string): Promise<void>;
  
  // Experience Options (Products)
  getExperienceOptions(category?: string): Promise<ExperienceOption[]>;
  getAllExperienceOptions(): Promise<ExperienceOption[]>;
  getExperienceOption(id: string): Promise<ExperienceOption | undefined>;
  createExperienceOption(option: InsertExperienceOption): Promise<ExperienceOption>;
  updateExperienceOption(id: string, data: Partial<InsertExperienceOption>): Promise<ExperienceOption | undefined>;
  deleteExperienceOption(id: string): Promise<void>;
  
  // Date Templates (Boxes)
  getDateTemplates(): Promise<DateTemplate[]>;
  getDateTemplate(id: string): Promise<DateTemplate | undefined>;
  createDateTemplate(template: InsertDateTemplate): Promise<DateTemplate>;
  updateDateTemplate(id: string, data: Partial<InsertDateTemplate>): Promise<DateTemplate | undefined>;
  deleteDateTemplate(id: string): Promise<void>;
  
  // Date Sessions
  getPatronSessions(patronId: string): Promise<DateSession[]>;
  getRecipientSessions(recipientId: string): Promise<DateSession[]>;
  getDateSession(id: string): Promise<DateSession | undefined>;
  createDateSession(session: InsertDateSession): Promise<DateSession>;
  updateDateSession(id: string, data: Partial<InsertDateSession>): Promise<DateSession | undefined>;
  
  // Date Session Options
  getSessionOptions(sessionId: string): Promise<DateSessionOption[]>;
  addSessionOption(option: InsertDateSessionOption): Promise<DateSessionOption>;
  removeSessionOption(id: string): Promise<void>;
  
  // Notifications
  getNotifications(userId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: string): Promise<void>;
  
  // Taxi Requests
  getTaxiRequest(sessionId: string): Promise<TaxiRequest | undefined>;
  createTaxiRequest(request: InsertTaxiRequest): Promise<TaxiRequest>;
  updateTaxiRequest(id: string, data: Partial<InsertTaxiRequest>): Promise<TaxiRequest | undefined>;
  
  // Patron Saved Items
  getPatronSavedItems(patronId: string): Promise<PatronSavedItem[]>;
  createPatronSavedItem(item: InsertPatronSavedItem): Promise<PatronSavedItem>;
  deletePatronSavedItem(id: string): Promise<void>;
  
  // Recipient Saved Items
  getRecipientSavedItems(recipientId: string): Promise<RecipientSavedItem[]>;
  createRecipientSavedItem(item: InsertRecipientSavedItem): Promise<RecipientSavedItem>;
  deleteRecipientSavedItem(id: string): Promise<void>;
  
  // Partner Blacklist
  getBlacklist(ownerId: string): Promise<PartnerBlacklist[]>;
  addToBlacklist(entry: InsertPartnerBlacklist): Promise<PartnerBlacklist>;
  removeFromBlacklist(id: string): Promise<void>;
  isBlocked(ownerId: string, partnerCode: string): Promise<boolean>;
  
  // Session Reviews
  getReviewsByUser(userId: string): Promise<SessionReview[]>;
  getReviewBySession(sessionId: string): Promise<SessionReview | undefined>;
  createReview(review: InsertSessionReview): Promise<SessionReview>;
  updateReview(id: string, data: Partial<InsertSessionReview>): Promise<SessionReview | undefined>;
  
  // SOS Taxi Requests
  createSosTaxiRequest(request: InsertSosTaxiRequest): Promise<SosTaxiRequest>;
  getSosTaxiRequests(recipientId: string): Promise<SosTaxiRequest[]>;
  
  // Upcoming Sessions
  getUpcomingSession(userId: string, role: 'patron' | 'recipient'): Promise<DateSession | undefined>;
  
  // Scheduled jobs
  getSessionsCompletedBetween(startDate: Date, endDate: Date): Promise<DateSession[]>;
  getInactivePatronsAfter45Days(): Promise<{ patronId: string; lastSessionId: string; completedAt: Date }[]>;
  hasActiveSessionsSince(patronId: string, sinceDate: Date): Promise<boolean>;
  getPatronsWithFrequentFlowerOrders(): Promise<{ patronId: string; thirdOrderSessionId: string; thirdOrderCompletedAt: Date }[]>;
  getDraftSessionsCreatedBefore14Today(): Promise<DateSession[]>;
  getDraftSessionsCreatedOnDay3(): Promise<DateSession[]>;
  
  // Cart operations
  getCartItems(sessionId: string): Promise<(DateSessionOption & { option: ExperienceOption })[]>;
  addToCart(sessionId: string, optionId: string, quantity: number, priceAtSelection: string): Promise<DateSessionOption>;
  updateCartItemQuantity(id: string, quantity: number): Promise<DateSessionOption | undefined>;
  removeFromCart(id: string): Promise<void>;
  clearCart(sessionId: string): Promise<void>;
  finalizeCart(sessionId: string): Promise<void>;
  getOrCreateDraftSession(patronId: string, recipientId: string): Promise<DateSession>;
  
  // Story cart operations (without requiring recipient)
  getDraftSessionWithoutRecipient(patronId: string): Promise<DateSession | undefined>;
  createDraftSessionWithoutRecipient(patronId: string): Promise<DateSession>;
  addStoryToCart(sessionId: string, storyId: string, title: string, price: string | number, description: string, mood: string): Promise<DateSessionOption>;
  
  // Admin operations
  getAllUsers(): Promise<UserProfile[]>;
  getAllDateSessions(): Promise<DateSession[]>;
  updateDateSessionStatus(id: string, status: string): Promise<DateSession | undefined>;
  getAllSiteContent(): Promise<SiteContent[]>;
  getAllBanners(): Promise<Banner[]>;
  getAllScenarios(): Promise<Scenario[]>;
  getAllPublishedStories(): Promise<PublishedStory[]>;
  getAllSupportTickets(): Promise<SupportTicket[]>;
  
  // Scenario Categories
  getAllScenarioCategories(): Promise<ScenarioCategory[]>;
  getScenarioCategory(id: string): Promise<ScenarioCategory | undefined>;
  createScenarioCategory(category: InsertScenarioCategory): Promise<ScenarioCategory>;
  updateScenarioCategory(id: string, data: Partial<InsertScenarioCategory>): Promise<ScenarioCategory | undefined>;
  deleteScenarioCategory(id: string): Promise<void>;
  
  // Scenario CRUD
  getScenario(id: string): Promise<Scenario | undefined>;
  createScenario(scenario: InsertScenario): Promise<Scenario>;
  updateScenario(id: string, data: Partial<InsertScenario>): Promise<Scenario | undefined>;
  deleteScenario(id: string): Promise<void>;
  
  // Partners
  getAllPartners(): Promise<Partner[]>;
  getPartner(id: string): Promise<Partner | undefined>;
  createPartner(partner: InsertPartner): Promise<Partner>;
  updatePartner(id: string, data: Partial<InsertPartner>): Promise<Partner | undefined>;
  deletePartner(id: string): Promise<void>;
  
  // Partner Shop Profiles
  getPartnerShopProfile(userId: string): Promise<PartnerShopProfile | undefined>;
  createPartnerShopProfile(profile: InsertPartnerShopProfile): Promise<PartnerShopProfile>;
  updatePartnerShopProfile(userId: string, data: Partial<InsertPartnerShopProfile>): Promise<PartnerShopProfile | undefined>;
  setPartnerStatus(userId: string, isPartner: boolean): Promise<UserProfile | undefined>;
  getAllPartnerUsers(): Promise<UserProfile[]>;
  
  // Partner Orders
  getPartnerOrders(partnerId: string, status?: string): Promise<PartnerOrder[]>;
  getPartnerOrder(id: string): Promise<PartnerOrder | undefined>;
  createPartnerOrder(order: InsertPartnerOrder): Promise<PartnerOrder>;
  updatePartnerOrder(id: string, data: Partial<InsertPartnerOrder>): Promise<PartnerOrder | undefined>;
  
  // Partner Finance Transactions
  getPartnerFinanceTransactions(partnerId: string): Promise<PartnerFinanceTransaction[]>;
  createPartnerFinanceTransaction(transaction: InsertPartnerFinanceTransaction): Promise<PartnerFinanceTransaction>;
  getPartnerBalance(partnerId: string): Promise<{ available: number; pending: number }>;
  
  // Partner Product Reviews
  getPartnerProductReviews(partnerId: string): Promise<PartnerProductReview[]>;
  createPartnerProductReview(review: InsertPartnerProductReview): Promise<PartnerProductReview>;
  respondToReview(id: string, response: string): Promise<PartnerProductReview | undefined>;
  
  // Partner Statistics
  getPartnerStats(partnerId: string): Promise<{
    monthlyEarnings: number;
    monthlyOrders: number;
    averageCheck: number;
    conversionRate: number;
    totalFavorites: number;
    averageRating: number;
    totalReviews: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: { ...userData, updatedAt: new Date() },
      })
      .returning();
    return user;
  }

  // User Profiles
  async getProfile(userId: string): Promise<UserProfile | undefined> {
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.userId, userId));
    return profile;
  }

  async createProfile(profile: InsertUserProfile): Promise<UserProfile> {
    const [created] = await db.insert(userProfiles).values(profile).returning();
    return created;
  }

  async updateProfile(userId: string, data: Partial<InsertUserProfile>): Promise<UserProfile | undefined> {
    const [updated] = await db
      .update(userProfiles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return updated;
  }

  async getProfileByEmail(email: string): Promise<UserProfile | undefined> {
    const normalizedEmail = email.trim().toLowerCase();
    const [profile] = await db.select().from(userProfiles).where(eq(userProfiles.email, normalizedEmail));
    return profile;
  }

  async getAllAdmins(): Promise<UserProfile[]> {
    return await db.select().from(userProfiles).where(eq(userProfiles.isAdmin, true));
  }

  async setAdminStatus(userId: string, isAdmin: boolean): Promise<UserProfile | undefined> {
    const [updated] = await db
      .update(userProfiles)
      .set({ isAdmin, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return updated;
  }

  // Recipient Profiles
  async getRecipientProfile(userId: string): Promise<RecipientProfile | undefined> {
    const [profile] = await db.select().from(recipientProfiles).where(eq(recipientProfiles.userId, userId));
    return profile;
  }

  async getRecipientByShareCode(code: string): Promise<RecipientProfile | undefined> {
    const [profile] = await db.select().from(recipientProfiles).where(eq(recipientProfiles.shareCode, code));
    return profile;
  }

  async createRecipientProfile(profile: InsertRecipientProfile, email?: string, phone?: string): Promise<RecipientProfile> {
    // Generate deterministic share code based on email and phone (permanent, never changes)
    let shareCode: string;
    if (email && phone) {
      // Create a deterministic code from email + phone using simple hash
      const input = `${email.toLowerCase().trim()}:${phone.replace(/\D/g, '')}`;
      let hash = 0;
      for (let i = 0; i < input.length; i++) {
        const char = input.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32bit integer
      }
      // Convert to alphanumeric code (5 digits + 1 letter)
      const absHash = Math.abs(hash);
      const digits = String(absHash % 100000).padStart(5, '0');
      const letter = String.fromCharCode(65 + (absHash % 26)); // A-Z
      shareCode = digits + letter;
    } else {
      // Fallback: use userId-based code if no email/phone
      const input = profile.userId;
      let hash = 0;
      for (let i = 0; i < input.length; i++) {
        const char = input.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
      }
      const absHash = Math.abs(hash);
      const digits = String(absHash % 100000).padStart(5, '0');
      const letter = String.fromCharCode(65 + (absHash % 26));
      shareCode = digits + letter;
    }
    
    const [created] = await db.insert(recipientProfiles).values({ ...profile, shareCode }).returning();
    return created;
  }

  async updateRecipientProfile(userId: string, data: Partial<InsertRecipientProfile>): Promise<RecipientProfile | undefined> {
    const [updated] = await db
      .update(recipientProfiles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(recipientProfiles.userId, userId))
      .returning();
    return updated;
  }

  // Patron Profiles
  async getPatronProfile(userId: string): Promise<PatronProfile | undefined> {
    const [profile] = await db.select().from(patronProfiles).where(eq(patronProfiles.userId, userId));
    return profile;
  }

  async createPatronProfile(profile: InsertPatronProfile): Promise<PatronProfile> {
    const [created] = await db.insert(patronProfiles).values(profile).returning();
    return created;
  }

  async updatePatronProfile(userId: string, data: Partial<InsertPatronProfile>): Promise<PatronProfile | undefined> {
    const [updated] = await db
      .update(patronProfiles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(patronProfiles.userId, userId))
      .returning();
    return updated;
  }

  // Wishlist
  async getWishlistItems(userId: string): Promise<WishlistItem[]> {
    return db.select().from(wishlistItems).where(eq(wishlistItems.userId, userId)).orderBy(desc(wishlistItems.priority));
  }

  async getPublicWishlistItems(userId: string): Promise<WishlistItem[]> {
    return db.select().from(wishlistItems).where(
      and(eq(wishlistItems.userId, userId), eq(wishlistItems.isPublic, true))
    ).orderBy(desc(wishlistItems.priority));
  }

  async createWishlistItem(item: InsertWishlistItem): Promise<WishlistItem> {
    const [created] = await db.insert(wishlistItems).values(item).returning();
    return created;
  }

  async deleteWishlistItem(id: string): Promise<void> {
    await db.delete(wishlistItems).where(eq(wishlistItems.id, id));
  }

  // Experience Options
  async getExperienceOptions(category?: string): Promise<ExperienceOption[]> {
    if (category) {
      return db.select().from(experienceOptions).where(
        and(eq(experienceOptions.category, category as any), eq(experienceOptions.isActive, true))
      );
    }
    return db.select().from(experienceOptions).where(eq(experienceOptions.isActive, true));
  }

  async getExperienceOption(id: string): Promise<ExperienceOption | undefined> {
    const [option] = await db.select().from(experienceOptions).where(eq(experienceOptions.id, id));
    return option;
  }

  async createExperienceOption(option: InsertExperienceOption): Promise<ExperienceOption> {
    const [created] = await db.insert(experienceOptions).values(option).returning();
    return created;
  }

  async getAllExperienceOptions(): Promise<ExperienceOption[]> {
    return db.select().from(experienceOptions).orderBy(desc(experienceOptions.createdAt));
  }

  async updateExperienceOption(id: string, data: Partial<InsertExperienceOption>): Promise<ExperienceOption | undefined> {
    const updateData = { ...data, updatedAt: new Date() };
    const [updated] = await db.update(experienceOptions).set(updateData).where(eq(experienceOptions.id, id)).returning();
    return updated;
  }

  async deleteExperienceOption(id: string): Promise<void> {
    await db.delete(experienceOptions).where(eq(experienceOptions.id, id));
  }

  // Date Templates
  async getDateTemplates(): Promise<DateTemplate[]> {
    return db.select().from(dateTemplates).where(eq(dateTemplates.isActive, true));
  }

  async getDateTemplate(id: string): Promise<DateTemplate | undefined> {
    const [template] = await db.select().from(dateTemplates).where(eq(dateTemplates.id, id));
    return template;
  }

  async createDateTemplate(template: InsertDateTemplate): Promise<DateTemplate> {
    const [created] = await db.insert(dateTemplates).values(template).returning();
    return created;
  }

  async updateDateTemplate(id: string, data: Partial<InsertDateTemplate>): Promise<DateTemplate | undefined> {
    const [updated] = await db.update(dateTemplates).set(data).where(eq(dateTemplates.id, id)).returning();
    return updated;
  }

  async deleteDateTemplate(id: string): Promise<void> {
    await db.delete(dateTemplates).where(eq(dateTemplates.id, id));
  }

  // Date Sessions
  async getPatronSessions(patronId: string): Promise<DateSession[]> {
    return db.select().from(dateSessions).where(eq(dateSessions.patronId, patronId)).orderBy(desc(dateSessions.createdAt));
  }

  async getRecipientSessions(recipientId: string): Promise<DateSession[]> {
    return db.select().from(dateSessions).where(
      and(eq(dateSessions.recipientId, recipientId), inArray(dateSessions.status, ['paid', 'preparing', 'delivered', 'completed']))
    ).orderBy(desc(dateSessions.createdAt));
  }

  async getDateSession(id: string): Promise<DateSession | undefined> {
    const [session] = await db.select().from(dateSessions).where(eq(dateSessions.id, id));
    return session;
  }

  async createDateSession(session: InsertDateSession): Promise<DateSession> {
    const [created] = await db.insert(dateSessions).values(session).returning();
    return created;
  }

  async updateDateSession(id: string, data: Partial<InsertDateSession>): Promise<DateSession | undefined> {
    const [updated] = await db
      .update(dateSessions)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(dateSessions.id, id))
      .returning();
    return updated;
  }

  // Date Session Options
  async getSessionOptions(sessionId: string): Promise<DateSessionOption[]> {
    return db.select().from(dateSessionOptions).where(eq(dateSessionOptions.sessionId, sessionId));
  }

  async addSessionOption(option: InsertDateSessionOption): Promise<DateSessionOption> {
    const [created] = await db.insert(dateSessionOptions).values(option).returning();
    return created;
  }

  async removeSessionOption(id: string): Promise<void> {
    await db.delete(dateSessionOptions).where(eq(dateSessionOptions.id, id));
  }

  // Notifications
  async getNotifications(userId: string): Promise<Notification[]> {
    return db.select().from(notifications).where(eq(notifications.userId, userId)).orderBy(desc(notifications.createdAt));
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [created] = await db.insert(notifications).values(notification).returning();
    return created;
  }

  async markNotificationRead(id: string): Promise<void> {
    await db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id));
  }

  // Taxi Requests
  async getTaxiRequest(sessionId: string): Promise<TaxiRequest | undefined> {
    const [request] = await db.select().from(taxiRequests).where(eq(taxiRequests.sessionId, sessionId));
    return request;
  }

  async createTaxiRequest(request: InsertTaxiRequest): Promise<TaxiRequest> {
    const [created] = await db.insert(taxiRequests).values(request).returning();
    return created;
  }

  async updateTaxiRequest(id: string, data: Partial<InsertTaxiRequest>): Promise<TaxiRequest | undefined> {
    const [updated] = await db
      .update(taxiRequests)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(taxiRequests.id, id))
      .returning();
    return updated;
  }

  // Patron Saved Items
  async getPatronSavedItems(patronId: string): Promise<PatronSavedItem[]> {
    return db.select().from(patronSavedItems).where(eq(patronSavedItems.patronId, patronId)).orderBy(desc(patronSavedItems.createdAt));
  }

  async createPatronSavedItem(item: InsertPatronSavedItem): Promise<PatronSavedItem> {
    const [created] = await db.insert(patronSavedItems).values(item).returning();
    return created;
  }

  async deletePatronSavedItem(id: string): Promise<void> {
    await db.delete(patronSavedItems).where(eq(patronSavedItems.id, id));
  }

  // Recipient Saved Items
  async getRecipientSavedItems(recipientId: string): Promise<RecipientSavedItem[]> {
    return db.select().from(recipientSavedItems).where(eq(recipientSavedItems.recipientId, recipientId)).orderBy(desc(recipientSavedItems.createdAt));
  }

  async createRecipientSavedItem(item: InsertRecipientSavedItem): Promise<RecipientSavedItem> {
    const [created] = await db.insert(recipientSavedItems).values(item).returning();
    return created;
  }

  async deleteRecipientSavedItem(id: string): Promise<void> {
    await db.delete(recipientSavedItems).where(eq(recipientSavedItems.id, id));
  }

  // Partner Blacklist
  async getBlacklist(ownerId: string): Promise<PartnerBlacklist[]> {
    return db.select().from(partnerBlacklist).where(eq(partnerBlacklist.ownerId, ownerId)).orderBy(desc(partnerBlacklist.createdAt));
  }

  async addToBlacklist(entry: InsertPartnerBlacklist): Promise<PartnerBlacklist> {
    const [created] = await db.insert(partnerBlacklist).values(entry).returning();
    return created;
  }

  async removeFromBlacklist(id: string): Promise<void> {
    await db.delete(partnerBlacklist).where(eq(partnerBlacklist.id, id));
  }

  async isBlocked(ownerId: string, partnerCode: string): Promise<boolean> {
    const [entry] = await db.select().from(partnerBlacklist).where(
      and(eq(partnerBlacklist.ownerId, ownerId), eq(partnerBlacklist.blockedPartnerCode, partnerCode))
    );
    return !!entry;
  }

  // Session Reviews
  async getReviewsByUser(userId: string): Promise<SessionReview[]> {
    return db.select().from(sessionReviews).where(eq(sessionReviews.reviewerId, userId)).orderBy(desc(sessionReviews.createdAt));
  }

  async getReviewBySession(sessionId: string): Promise<SessionReview | undefined> {
    const [review] = await db.select().from(sessionReviews).where(eq(sessionReviews.sessionId, sessionId));
    return review;
  }

  async createReview(review: InsertSessionReview): Promise<SessionReview> {
    const [created] = await db.insert(sessionReviews).values(review).returning();
    return created;
  }

  async updateReview(id: string, data: Partial<InsertSessionReview>): Promise<SessionReview | undefined> {
    const [updated] = await db
      .update(sessionReviews)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(sessionReviews.id, id))
      .returning();
    return updated;
  }

  // SOS Taxi Requests
  async createSosTaxiRequest(request: InsertSosTaxiRequest): Promise<SosTaxiRequest> {
    const [created] = await db.insert(sosTaxiRequests).values(request).returning();
    return created;
  }

  async getSosTaxiRequests(recipientId: string): Promise<SosTaxiRequest[]> {
    return db.select().from(sosTaxiRequests).where(eq(sosTaxiRequests.recipientId, recipientId)).orderBy(desc(sosTaxiRequests.createdAt));
  }

  // Upcoming Sessions
  async getUpcomingSession(userId: string, role: 'patron' | 'recipient'): Promise<DateSession | undefined> {
    const now = new Date();
    if (role === 'patron') {
      const [session] = await db.select().from(dateSessions).where(
        and(
          eq(dateSessions.patronId, userId),
          inArray(dateSessions.status, ['paid', 'preparing', 'delivered']),
          gte(dateSessions.scheduledDate, now)
        )
      ).orderBy(asc(dateSessions.scheduledDate)).limit(1);
      return session;
    } else {
      const [session] = await db.select().from(dateSessions).where(
        and(
          eq(dateSessions.recipientId, userId),
          inArray(dateSessions.status, ['paid', 'preparing', 'delivered']),
          gte(dateSessions.scheduledDate, now)
        )
      ).orderBy(asc(dateSessions.scheduledDate)).limit(1);
      return session;
    }
  }

  // Scheduled jobs
  async getSessionsCompletedBetween(startDate: Date, endDate: Date): Promise<DateSession[]> {
    return db.select().from(dateSessions).where(
      and(
        eq(dateSessions.status, 'completed'),
        gte(dateSessions.updatedAt, startDate),
        lt(dateSessions.updatedAt, endDate)
      )
    );
  }

  async getInactivePatronsAfter45Days(): Promise<{ patronId: string; lastSessionId: string; completedAt: Date }[]> {
    const now = new Date();
    const targetDate = new Date(now);
    targetDate.setDate(targetDate.getDate() - 45);
    
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const completedSessions = await db.select()
      .from(dateSessions)
      .where(
        and(
          eq(dateSessions.status, 'completed'),
          gte(dateSessions.updatedAt, startOfDay),
          lt(dateSessions.updatedAt, endOfDay)
        )
      );

    const results: { patronId: string; lastSessionId: string; completedAt: Date }[] = [];

    for (const session of completedSessions) {
      const hasNewActivity = await this.hasActiveSessionsSince(session.patronId, session.updatedAt!);
      if (!hasNewActivity) {
        results.push({
          patronId: session.patronId,
          lastSessionId: session.id.toString(),
          completedAt: session.updatedAt!
        });
      }
    }

    return results;
  }

  async hasActiveSessionsSince(patronId: string, sinceDate: Date): Promise<boolean> {
    const sessions = await db.select()
      .from(dateSessions)
      .where(
        and(
          eq(dateSessions.patronId, patronId),
          gt(dateSessions.createdAt, sinceDate),
          sql`${dateSessions.status} != 'cancelled'`
        )
      )
      .limit(1);
    
    return sessions.length > 0;
  }

  async getPatronsWithFrequentFlowerOrders(): Promise<{ patronId: string; thirdOrderSessionId: string; thirdOrderCompletedAt: Date }[]> {
    const now = new Date();
    const fourMonthsAgo = new Date(now);
    fourMonthsAgo.setMonth(fourMonthsAgo.getMonth() - 4);

    // Target date: 7 days ago (looking for 3rd order that completed exactly 7 days ago)
    const targetDate = new Date(now);
    targetDate.setDate(targetDate.getDate() - 7);
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Get all completed sessions with flowers in the last 4 months
    const sessionsWithFlowers = await db.select({
      sessionId: dateSessions.id,
      patronId: dateSessions.patronId,
      completedAt: dateSessions.updatedAt
    })
    .from(dateSessions)
    .innerJoin(dateSessionOptions, eq(dateSessions.id, dateSessionOptions.sessionId))
    .innerJoin(experienceOptions, eq(dateSessionOptions.optionId, experienceOptions.id))
    .where(
      and(
        eq(dateSessions.status, 'completed'),
        eq(experienceOptions.category, 'flowers'),
        gte(dateSessions.updatedAt, fourMonthsAgo)
      )
    )
    .orderBy(asc(dateSessions.updatedAt));

    // Group by patron and find those with 3rd order exactly 7 days ago
    const patronOrders: Map<string, { sessionId: number; completedAt: Date }[]> = new Map();
    
    for (const session of sessionsWithFlowers) {
      const orders = patronOrders.get(session.patronId) || [];
      // Avoid duplicates if multiple flower options in same session
      if (!orders.find(o => o.sessionId === session.sessionId)) {
        orders.push({ sessionId: session.sessionId, completedAt: session.completedAt! });
      }
      patronOrders.set(session.patronId, orders);
    }

    const results: { patronId: string; thirdOrderSessionId: string; thirdOrderCompletedAt: Date }[] = [];

    for (const [patronId, orders] of patronOrders) {
      if (orders.length >= 3) {
        const thirdOrder = orders[2]; // 0-indexed, so index 2 is the 3rd order
        // Check if 3rd order was completed exactly 7 days ago
        if (thirdOrder.completedAt >= startOfDay && thirdOrder.completedAt <= endOfDay) {
          results.push({
            patronId,
            thirdOrderSessionId: thirdOrder.sessionId.toString(),
            thirdOrderCompletedAt: thirdOrder.completedAt
          });
        }
      }
    }

    return results;
  }

  async getDraftSessionsCreatedBefore14Today(): Promise<DateSession[]> {
    // For 20:00 same-day reminder: find drafts created before 14:00 today
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    
    const cutoffTime = new Date(now);
    cutoffTime.setHours(14, 0, 0, 0);
    
    return db.select()
      .from(dateSessions)
      .where(
        and(
          eq(dateSessions.status, 'draft'),
          gte(dateSessions.createdAt, todayStart),
          lt(dateSessions.createdAt, cutoffTime)
        )
      );
  }

  async getDraftSessionsCreatedOnDay3(): Promise<DateSession[]> {
    // For 10:00 day-3 reminder: find drafts created exactly 3 days ago
    const now = new Date();
    const targetDate = new Date(now);
    targetDate.setDate(targetDate.getDate() - 3);
    
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);
    
    return db.select()
      .from(dateSessions)
      .where(
        and(
          eq(dateSessions.status, 'draft'),
          gte(dateSessions.createdAt, startOfDay),
          lt(dateSessions.createdAt, endOfDay)
        )
      );
  }

  // Cart operations
  async getCartItems(sessionId: string): Promise<(DateSessionOption & { option: ExperienceOption })[]> {
    // Get all cart items for this session
    const allCartItems = await db.select()
      .from(dateSessionOptions)
      .where(
        and(
          eq(dateSessionOptions.sessionId, sessionId),
          eq(dateSessionOptions.phase, 'cart')
        )
      )
      .orderBy(desc(dateSessionOptions.createdAt));

    // Separate regular options from story items
    const regularItems = allCartItems.filter(item => !item.optionId.startsWith('story:'));
    const storyItems = allCartItems.filter(item => item.optionId.startsWith('story:'));

    // Fetch real experience options for regular items
    const regularOptionIds = regularItems.map(item => item.optionId);
    let optionsMap = new Map<string, ExperienceOption>();
    
    if (regularOptionIds.length > 0) {
      const options = await db.select()
        .from(experienceOptions)
        .where(sql`${experienceOptions.id} IN (${sql.join(regularOptionIds.map(id => sql`${id}`), sql`, `)})`);
      options.forEach(opt => optionsMap.set(opt.id, opt));
    }

    // Build result with regular items + synthetic option data for stories
    const result: (DateSessionOption & { option: ExperienceOption })[] = [];

    for (const item of allCartItems) {
      if (item.optionId.startsWith('story:')) {
        // Create synthetic option for story items
        const customizations = item.customizations as { title?: string; description?: string; mood?: string; originalPrice?: string } || {};
        const syntheticOption: ExperienceOption = {
          id: item.optionId,
          category: 'activity',
          name: customizations.title || 'История',
          description: customizations.description || null,
          imageUrl: null,
          images: null,
          price: item.priceAtSelection,
          partnerId: null,
          partnerName: customizations.mood || null,
          requiresSize: false,
          requiresAddress: false,
          isActive: true,
          isFeatured: false,
          availableCities: null,
          metadata: null,
          createdAt: item.createdAt,
          updatedAt: item.createdAt,
        };
        result.push({ ...item, option: syntheticOption });
      } else {
        const option = optionsMap.get(item.optionId);
        if (option) {
          result.push({ ...item, option });
        }
      }
    }

    return result;
  }

  async addToCart(sessionId: string, optionId: string, quantity: number, priceAtSelection: string): Promise<DateSessionOption> {
    // Check if item already exists in cart
    const [existing] = await db.select()
      .from(dateSessionOptions)
      .where(
        and(
          eq(dateSessionOptions.sessionId, sessionId),
          eq(dateSessionOptions.optionId, optionId),
          eq(dateSessionOptions.phase, 'cart')
        )
      );

    if (existing) {
      // Update quantity
      const newQuantity = (existing.quantity || 1) + quantity;
      const [updated] = await db.update(dateSessionOptions)
        .set({ quantity: newQuantity })
        .where(eq(dateSessionOptions.id, existing.id))
        .returning();
      return updated;
    }

    // Insert new cart item
    const [item] = await db.insert(dateSessionOptions)
      .values({
        sessionId,
        optionId,
        quantity,
        priceAtSelection,
        phase: 'cart'
      })
      .returning();
    return item;
  }

  async updateCartItemQuantity(id: string, quantity: number): Promise<DateSessionOption | undefined> {
    const [updated] = await db.update(dateSessionOptions)
      .set({ quantity })
      .where(
        and(
          eq(dateSessionOptions.id, id),
          eq(dateSessionOptions.phase, 'cart')
        )
      )
      .returning();
    return updated;
  }

  async removeFromCart(id: string): Promise<void> {
    await db.delete(dateSessionOptions)
      .where(
        and(
          eq(dateSessionOptions.id, id),
          eq(dateSessionOptions.phase, 'cart')
        )
      );
  }

  async clearCart(sessionId: string): Promise<void> {
    await db.delete(dateSessionOptions)
      .where(
        and(
          eq(dateSessionOptions.sessionId, sessionId),
          eq(dateSessionOptions.phase, 'cart')
        )
      );
  }

  async finalizeCart(sessionId: string): Promise<void> {
    // Move all cart items to committed phase
    await db.update(dateSessionOptions)
      .set({ phase: 'committed' })
      .where(
        and(
          eq(dateSessionOptions.sessionId, sessionId),
          eq(dateSessionOptions.phase, 'cart')
        )
      );

    // Calculate and update session totals
    const committedItems = await db.select()
      .from(dateSessionOptions)
      .where(
        and(
          eq(dateSessionOptions.sessionId, sessionId),
          eq(dateSessionOptions.phase, 'committed')
        )
      );

    const subtotal = committedItems.reduce((sum, item) => {
      const price = parseFloat(item.priceAtSelection);
      const qty = item.quantity || 1;
      return sum + (price * qty);
    }, 0);

    const serviceFee = subtotal * 0.1; // 10% service fee
    const total = subtotal + serviceFee;

    await db.update(dateSessions)
      .set({
        subtotal: subtotal.toFixed(2),
        serviceFee: serviceFee.toFixed(2),
        total: total.toFixed(2),
        status: 'pending_payment',
        updatedAt: new Date()
      })
      .where(eq(dateSessions.id, sessionId));
  }

  async getOrCreateDraftSession(patronId: string, recipientId: string): Promise<DateSession> {
    // Look for existing draft session
    const [existing] = await db.select()
      .from(dateSessions)
      .where(
        and(
          eq(dateSessions.patronId, patronId),
          eq(dateSessions.recipientId, recipientId),
          eq(dateSessions.status, 'draft')
        )
      )
      .orderBy(desc(dateSessions.createdAt))
      .limit(1);

    if (existing) {
      return existing;
    }

    // Create new draft session
    const [session] = await db.insert(dateSessions)
      .values({
        patronId,
        recipientId,
        status: 'draft'
      })
      .returning();
    return session;
  }
  
  async getDraftSessionWithoutRecipient(patronId: string): Promise<DateSession | undefined> {
    const [existing] = await db.select()
      .from(dateSessions)
      .where(
        and(
          eq(dateSessions.patronId, patronId),
          isNull(dateSessions.recipientId),
          eq(dateSessions.status, 'draft')
        )
      )
      .orderBy(desc(dateSessions.createdAt))
      .limit(1);
    return existing;
  }
  
  async createDraftSessionWithoutRecipient(patronId: string): Promise<DateSession> {
    const [session] = await db.insert(dateSessions)
      .values({
        patronId,
        status: 'draft'
      })
      .returning();
    return session;
  }
  
  async addStoryToCart(sessionId: string, storyId: string, title: string, price: string | number, description: string, mood: string): Promise<DateSessionOption> {
    // Parse price - handle both string (e.g., "от 25 000") and number (e.g., 25000)
    const numericPrice = typeof price === 'number' ? String(price) : String(price).replace(/[^\d]/g, '');
    
    const [item] = await db.insert(dateSessionOptions)
      .values({
        sessionId,
        optionId: `story:${storyId}`,
        quantity: 1,
        priceAtSelection: numericPrice,
        phase: 'cart',
        customizations: { title, description, mood, originalPrice: price }
      })
      .returning();
    return item;
  }

  // Admin operations
  async getAllUsers(): Promise<UserProfile[]> {
    return await db.select().from(userProfiles).orderBy(desc(userProfiles.createdAt));
  }

  async getAllDateSessions(): Promise<DateSession[]> {
    return await db.select().from(dateSessions).orderBy(desc(dateSessions.createdAt));
  }

  async updateDateSessionStatus(id: string, status: string): Promise<DateSession | undefined> {
    const [updated] = await db
      .update(dateSessions)
      .set({ status, updatedAt: new Date() })
      .where(eq(dateSessions.id, id))
      .returning();
    return updated;
  }

  async getAllSiteContent(): Promise<SiteContent[]> {
    return await db.select().from(siteContent).orderBy(desc(siteContent.updatedAt));
  }

  async getAllBanners(): Promise<Banner[]> {
    return await db.select().from(banners).orderBy(desc(banners.updatedAt));
  }

  async getAllScenarios(): Promise<Scenario[]> {
    return await db.select().from(scenarios).orderBy(desc(scenarios.updatedAt));
  }

  async getAllPublishedStories(): Promise<PublishedStory[]> {
    return await db.select().from(publishedStories).orderBy(desc(publishedStories.createdAt));
  }

  async getAllSupportTickets(): Promise<SupportTicket[]> {
    return await db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt));
  }

  // Scenario Categories
  async getAllScenarioCategories(): Promise<ScenarioCategory[]> {
    return await db.select().from(scenarioCategories).orderBy(asc(scenarioCategories.displayOrder));
  }

  async getScenarioCategory(id: string): Promise<ScenarioCategory | undefined> {
    const [category] = await db.select().from(scenarioCategories).where(eq(scenarioCategories.id, id));
    return category;
  }

  async createScenarioCategory(category: InsertScenarioCategory): Promise<ScenarioCategory> {
    const [created] = await db.insert(scenarioCategories).values(category).returning();
    return created;
  }

  async updateScenarioCategory(id: string, data: Partial<InsertScenarioCategory>): Promise<ScenarioCategory | undefined> {
    const [updated] = await db
      .update(scenarioCategories)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(scenarioCategories.id, id))
      .returning();
    return updated;
  }

  async deleteScenarioCategory(id: string): Promise<void> {
    await db.delete(scenarioCategories).where(eq(scenarioCategories.id, id));
  }

  // Scenario CRUD
  async getScenario(id: string): Promise<Scenario | undefined> {
    const [scenario] = await db.select().from(scenarios).where(eq(scenarios.id, id));
    return scenario;
  }

  async createScenario(scenario: InsertScenario): Promise<Scenario> {
    const [created] = await db.insert(scenarios).values(scenario).returning();
    return created;
  }

  async updateScenario(id: string, data: Partial<InsertScenario>): Promise<Scenario | undefined> {
    const [updated] = await db
      .update(scenarios)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(scenarios.id, id))
      .returning();
    return updated;
  }

  async deleteScenario(id: string): Promise<void> {
    await db.delete(scenarios).where(eq(scenarios.id, id));
  }

  // Partners
  async getAllPartners(): Promise<Partner[]> {
    return await db.select().from(partners).orderBy(asc(partners.displayOrder), desc(partners.createdAt));
  }

  async getPartner(id: string): Promise<Partner | undefined> {
    const [partner] = await db.select().from(partners).where(eq(partners.id, id));
    return partner;
  }

  async createPartner(partner: InsertPartner): Promise<Partner> {
    const [created] = await db.insert(partners).values(partner).returning();
    return created;
  }

  async updatePartner(id: string, data: Partial<InsertPartner>): Promise<Partner | undefined> {
    const [updated] = await db
      .update(partners)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(partners.id, id))
      .returning();
    return updated;
  }

  async deletePartner(id: string): Promise<void> {
    await db.delete(partners).where(eq(partners.id, id));
  }

  // Partner Shop Profiles
  async getPartnerShopProfile(userId: string): Promise<PartnerShopProfile | undefined> {
    const [profile] = await db.select().from(partnerShopProfiles).where(eq(partnerShopProfiles.userId, userId));
    return profile;
  }

  async createPartnerShopProfile(profile: InsertPartnerShopProfile): Promise<PartnerShopProfile> {
    const [created] = await db.insert(partnerShopProfiles).values(profile).returning();
    return created;
  }

  async updatePartnerShopProfile(userId: string, data: Partial<InsertPartnerShopProfile>): Promise<PartnerShopProfile | undefined> {
    const [updated] = await db
      .update(partnerShopProfiles)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(partnerShopProfiles.userId, userId))
      .returning();
    return updated;
  }

  async setPartnerStatus(userId: string, isPartner: boolean): Promise<UserProfile | undefined> {
    const [updated] = await db
      .update(userProfiles)
      .set({ isPartner, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();
    return updated;
  }

  async getAllPartnerUsers(): Promise<UserProfile[]> {
    return await db.select().from(userProfiles).where(eq(userProfiles.isPartner, true));
  }

  // Partner Orders
  async getPartnerOrders(partnerId: string, status?: string): Promise<PartnerOrder[]> {
    if (status) {
      return db.select().from(partnerOrders).where(
        and(eq(partnerOrders.partnerId, partnerId), eq(partnerOrders.status, status))
      ).orderBy(desc(partnerOrders.createdAt));
    }
    return db.select().from(partnerOrders).where(eq(partnerOrders.partnerId, partnerId)).orderBy(desc(partnerOrders.createdAt));
  }

  async getPartnerOrder(id: string): Promise<PartnerOrder | undefined> {
    const [order] = await db.select().from(partnerOrders).where(eq(partnerOrders.id, id));
    return order;
  }

  async createPartnerOrder(order: InsertPartnerOrder): Promise<PartnerOrder> {
    const [created] = await db.insert(partnerOrders).values(order).returning();
    return created;
  }

  async updatePartnerOrder(id: string, data: Partial<InsertPartnerOrder>): Promise<PartnerOrder | undefined> {
    const [updated] = await db
      .update(partnerOrders)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(partnerOrders.id, id))
      .returning();
    return updated;
  }

  // Partner Finance Transactions
  async getPartnerFinanceTransactions(partnerId: string): Promise<PartnerFinanceTransaction[]> {
    return db.select().from(partnerFinanceTransactions).where(eq(partnerFinanceTransactions.partnerId, partnerId)).orderBy(desc(partnerFinanceTransactions.createdAt));
  }

  async createPartnerFinanceTransaction(transaction: InsertPartnerFinanceTransaction): Promise<PartnerFinanceTransaction> {
    const [created] = await db.insert(partnerFinanceTransactions).values(transaction).returning();
    return created;
  }

  async getPartnerBalance(partnerId: string): Promise<{ available: number; pending: number }> {
    const transactions = await db.select().from(partnerFinanceTransactions).where(eq(partnerFinanceTransactions.partnerId, partnerId));
    
    let available = 0;
    let pending = 0;
    
    for (const tx of transactions) {
      const amount = parseFloat(tx.amount) || 0;
      if (tx.status === 'completed') {
        if (tx.type === 'earning') {
          available += amount;
        } else if (tx.type === 'payout') {
          available -= amount;
        }
      } else if (tx.status === 'pending') {
        pending += amount;
      }
    }
    
    return { available, pending };
  }

  // Partner Product Reviews
  async getPartnerProductReviews(partnerId: string): Promise<PartnerProductReview[]> {
    return db.select().from(partnerProductReviews).where(eq(partnerProductReviews.partnerId, partnerId)).orderBy(desc(partnerProductReviews.createdAt));
  }

  async createPartnerProductReview(review: InsertPartnerProductReview): Promise<PartnerProductReview> {
    const [created] = await db.insert(partnerProductReviews).values(review).returning();
    return created;
  }

  async respondToReview(id: string, response: string): Promise<PartnerProductReview | undefined> {
    const [updated] = await db
      .update(partnerProductReviews)
      .set({ partnerResponse: response, partnerRespondedAt: new Date(), updatedAt: new Date() })
      .where(eq(partnerProductReviews.id, id))
      .returning();
    return updated;
  }

  // Partner Statistics
  async getPartnerStats(partnerId: string): Promise<{
    monthlyEarnings: number;
    monthlyOrders: number;
    averageCheck: number;
    conversionRate: number;
    totalFavorites: number;
    averageRating: number;
    totalReviews: number;
  }> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    
    // Get monthly orders
    const monthlyOrdersList = await db.select().from(partnerOrders).where(
      and(eq(partnerOrders.partnerId, partnerId), gte(partnerOrders.createdAt, startOfMonth))
    );
    
    const monthlyOrders = monthlyOrdersList.length;
    const monthlyEarnings = monthlyOrdersList.reduce((sum, order) => sum + (parseFloat(order.partnerEarnings || '0') || 0), 0);
    const averageCheck = monthlyOrders > 0 ? monthlyOrdersList.reduce((sum, order) => sum + (parseFloat(order.totalPrice) || 0), 0) / monthlyOrders : 0;
    
    // Get reviews
    const reviews = await db.select().from(partnerProductReviews).where(eq(partnerProductReviews.partnerId, partnerId));
    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews : 0;
    
    return {
      monthlyEarnings,
      monthlyOrders,
      averageCheck,
      conversionRate: 0,
      totalFavorites: 0,
      averageRating,
      totalReviews,
    };
  }
}

export const storage = new DatabaseStorage();
