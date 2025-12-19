import { db } from "./db";
import { 
  userProfiles, 
  userNotificationPreferences, 
  notificationQueue, 
  notificationLog, 
  type NotificationEventType
} from "@shared/schema";
import { eq, and } from "drizzle-orm";

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

interface NotificationData {
  userId: string;
  eventType: NotificationEventType;
  variables: Record<string, string>;
  relatedSessionId?: string;
  relatedEntityId?: string;
}

interface TemplateVariables {
  userName?: string;
  sessionId?: string;
  orderNumber?: string;
  trackingNumber?: string;
  date?: string;
  time?: string;
  status?: string;
  itemName?: string;
  partnerName?: string;
  [key: string]: string | undefined;
}

const TELEGRAM_TEMPLATES: Record<NotificationEventType, string> = {
  scenario_started: "Для вас готовят сюрприз в Aethel. Мы сообщим, когда начнётся волшебство.",
  order_in_transit: "Заказ #{{orderNumber}} передан курьеру. Трек: {{trackingNumber}}. Доставка {{deliveryDate}}, {{deliveryTime}}.",
  taxi_request_pending: "Для вас заказано такси через Aethel. Подтвердите в приложении в течение 15 минут.",
  taxi_request_reminder: "Напоминание: подтвердите вызов такси. Без подтверждения запрос будет отменён через 10 мин.",
  date_followup: "Надеемся, вчерашняя история удалась. Сохраните память о вечере в Архиве Aethel.",
  security_settings_changed: "В {{changeDateTime}} были изменены настройки безопасности вашего профиля. Если это не вы — свяжитесь с нами.",
  inactivity_reengagement: "{{userName}}, готовы к новому вызову? Персональные идеи ждут вас в Aethel.",
  frequent_flowers_upsell: "Цените красивые жесты? Дарим скидку 40% на первую подписку Aethel Flora.",
  cart_abandoned_day1: "Ваш черновик «{{scenarioName}}» ждёт оформления в Aethel.",
  cart_abandoned_day3: "Ваш сценарий «{{scenarioName}}» почти готов. Нужна помощь? Мы рядом.",
  status_changed: "Заказ #{{orderNumber}} — статус изменён на: {{status}}",
  courier_assigned: "Курьер назначен на ваш заказ. Трек: {{trackingNumber}}",
  safety_feature_activated: "Функция безопасности активирована. Такси вызвано.",
  wishlist_item_added: "Новый элемент в вишлисте: {{itemName}}",
  date_reminder: "Напоминание: свидание {{date}} в {{time}}",
  delivery_started: "Заказ #{{orderNumber}} в пути!",
  delivery_completed: "Заказ #{{orderNumber}} успешно доставлен.",
  partner_linked: "{{partnerName}} теперь связан с вашим профилем.",
  review_requested: "Поделитесь впечатлениями о свидании!",
  payment_received: "Платёж за заказ #{{orderNumber}} успешно получен."
};

function applyTemplate(template: string, variables: TemplateVariables): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] || `{{${key}}}`);
}

export class NotificationService {
  async getUserPreferences(userId: string, eventType: NotificationEventType) {
    const [pref] = await db.select()
      .from(userNotificationPreferences)
      .where(and(
        eq(userNotificationPreferences.userId, userId),
        eq(userNotificationPreferences.eventType, eventType)
      ));
    return pref;
  }

  async isUserPaused(userId: string): Promise<boolean> {
    const [user] = await db.select({ paused: userProfiles.notificationsPaused })
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId));
    return user?.paused ?? false;
  }

  async getUserContact(userId: string) {
    const [user] = await db.select({
      firstName: userProfiles.firstName,
      telegramChatId: userProfiles.telegramChatId
    })
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId));
    return user;
  }

  async triggerNotification(data: NotificationData): Promise<void> {
    const { userId, eventType, variables, relatedSessionId, relatedEntityId } = data;

    const isPaused = await this.isUserPaused(userId);
    if (isPaused) {
      console.log(`[Notifications] User ${userId} has notifications paused, skipping`);
      return;
    }

    const preferences = await this.getUserPreferences(userId, eventType);
    if (!preferences || !preferences.telegramEnabled) {
      console.log(`[Notifications] Telegram disabled for user ${userId}, event ${eventType}`);
      return;
    }

    const contact = await this.getUserContact(userId);
    if (!contact) {
      console.log(`[Notifications] User contact not found for ${userId}`);
      return;
    }

    const templateVars: TemplateVariables = {
      userName: contact.firstName || "Уважаемый клиент",
      ...variables
    };

    await this.queueTelegramNotification({
      userId,
      eventType,
      templateVars,
      telegramChatId: contact.telegramChatId || TELEGRAM_CHAT_ID || undefined,
      relatedSessionId,
      relatedEntityId
    });
  }

  private async queueTelegramNotification(params: {
    userId: string;
    eventType: NotificationEventType;
    templateVars: TemplateVariables;
    telegramChatId?: string;
    relatedSessionId?: string;
    relatedEntityId?: string;
  }): Promise<void> {
    const { userId, eventType, templateVars, telegramChatId, relatedSessionId, relatedEntityId } = params;

    const template = TELEGRAM_TEMPLATES[eventType];
    const body = applyTemplate(template, templateVars);

    await db.insert(notificationQueue).values({
      userId,
      eventType,
      channel: "telegram",
      status: "pending",
      body,
      telegramChatId,
      relatedSessionId,
      relatedEntityId
    });

    console.log(`[Notifications] Queued Telegram notification for user ${userId}, event ${eventType}`);
  }

  async processQueue(): Promise<void> {
    const pendingItems = await db.select()
      .from(notificationQueue)
      .where(eq(notificationQueue.status, "pending"));

    for (const item of pendingItems) {
      try {
        await db.update(notificationQueue)
          .set({ status: "processing" })
          .where(eq(notificationQueue.id, item.id));

        const result = await this.sendTelegram(item.telegramChatId || TELEGRAM_CHAT_ID || "", item.body);

        await db.update(notificationQueue)
          .set({
            status: result.success ? "sent" : "failed",
            processedAt: new Date(),
            attempts: (item.attempts || 0) + 1,
            errorMessage: result.error
          })
          .where(eq(notificationQueue.id, item.id));

        await db.insert(notificationLog).values({
          userId: item.userId,
          eventType: item.eventType,
          channel: "telegram",
          status: result.success ? "success" : "failed",
          bodySummary: item.body.substring(0, 200),
          recipientMasked: item.telegramChatId ? `chat:***${item.telegramChatId.slice(-4)}` : undefined,
          relatedSessionId: item.relatedSessionId,
          relatedEntityId: item.relatedEntityId,
          errorMessage: result.error,
          sentAt: new Date()
        });

      } catch (error) {
        console.error(`[Notifications] Failed to process queue item ${item.id}:`, error);
        await db.update(notificationQueue)
          .set({
            status: "failed",
            attempts: (item.attempts || 0) + 1,
            errorMessage: error instanceof Error ? error.message : "Unknown error"
          })
          .where(eq(notificationQueue.id, item.id));
      }
    }
  }

  private async sendTelegram(chatId: string, body: string): Promise<{ success: boolean; error?: string }> {
    if (!TELEGRAM_BOT_TOKEN) {
      console.log("[Telegram] Bot token not configured");
      return { success: false, error: "Bot token not configured" };
    }

    if (!chatId) {
      console.log("[Telegram] No chat ID provided");
      return { success: false, error: "No chat ID" };
    }

    try {
      const message = `Aethel\n\n${body}`;
      const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML"
        })
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error("[Telegram] API error:", errorData);
        return { success: false, error: errorData };
      }

      console.log(`[Telegram] Message sent to ${chatId}`);
      return { success: true };
    } catch (e) {
      console.error("[Telegram] Failed to send message:", e);
      return { success: false, error: e instanceof Error ? e.message : "Unknown error" };
    }
  }

  async sendDirectTelegram(message: string, chatId?: string): Promise<{ success: boolean; error?: string }> {
    return this.sendTelegram(chatId || TELEGRAM_CHAT_ID || "", message);
  }

  async getNotificationPreferences(userId: string) {
    return await db.select()
      .from(userNotificationPreferences)
      .where(eq(userNotificationPreferences.userId, userId));
  }

  async updateNotificationPreference(
    userId: string, 
    eventType: NotificationEventType, 
    telegramEnabled: boolean
  ) {
    const existing = await this.getUserPreferences(userId, eventType);
    
    if (existing) {
      await db.update(userNotificationPreferences)
        .set({
          telegramEnabled,
          updatedAt: new Date()
        })
        .where(eq(userNotificationPreferences.id, existing.id));
    } else {
      await db.insert(userNotificationPreferences).values({
        userId,
        eventType,
        telegramEnabled
      });
    }
  }

  async setAllPreferences(
    userId: string, 
    preferences: Array<{ eventType: NotificationEventType; telegram: boolean }>
  ) {
    for (const pref of preferences) {
      await this.updateNotificationPreference(userId, pref.eventType, pref.telegram);
    }
  }

  async pauseNotifications(userId: string, paused: boolean) {
    await db.update(userProfiles)
      .set({
        notificationsPaused: paused,
        notificationsPausedAt: paused ? new Date() : null,
        updatedAt: new Date()
      })
      .where(eq(userProfiles.userId, userId));
  }

  async getNotificationHistory(userId: string, limit = 50) {
    return await db.select()
      .from(notificationLog)
      .where(eq(notificationLog.userId, userId))
      .orderBy(notificationLog.createdAt)
      .limit(limit);
  }
}

export const notificationService = new NotificationService();
