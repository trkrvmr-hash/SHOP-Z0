import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Bell, BellOff, Loader2, Send } from "lucide-react";
import { SiTelegram } from "react-icons/si";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import type { NotificationEventType, UserNotificationPreference } from "@shared/schema";

const ADMIN_EMAIL = "trkrvmr@gmail.com";

const EVENT_TYPE_LABELS: Record<NotificationEventType, { label: string; description: string }> = {
  scenario_started: { label: "Сценарий начат", description: "Партнёр начал готовить для вас сюрприз" },
  order_in_transit: { label: "Заказ в пути", description: "Бокс/письмо передан курьеру (только для организатора)" },
  taxi_request_pending: { label: "Запрос такси", description: "Такси заказано — требуется подтверждение" },
  taxi_request_reminder: { label: "Напоминание о такси", description: "Повторное напоминание" },
  date_followup: { label: "После свидания", description: "Сообщение на следующий день в 10:00" },
  security_settings_changed: { label: "Безопасность", description: "Изменения в настройках безопасности профиля" },
  inactivity_reengagement: { label: "Реактивация", description: "Персональные идеи через 45 дней после заказа" },
  frequent_flowers_upsell: { label: "Aethel Flora", description: "Предложение подписки на цветы" },
  cart_abandoned_day1: { label: "Брошенная корзина (день 1)", description: "Напоминание о черновике в 20:00" },
  cart_abandoned_day3: { label: "Брошенная корзина (день 3)", description: "Предложение помощи" },
  status_changed: { label: "Изменение статуса", description: "Статус заказа изменился" },
  courier_assigned: { label: "Назначен курьер", description: "Курьер назначен на доставку" },
  safety_feature_activated: { label: "Функция безопасности", description: "Активирована кнопка безопасности" },
  wishlist_item_added: { label: "Вишлист", description: "Новый элемент добавлен в вишлист" },
  date_reminder: { label: "Напоминание о дате", description: "Напоминание о запланированном свидании" },
  delivery_started: { label: "Начало доставки", description: "Заказ отправлен" },
  delivery_completed: { label: "Доставка завершена", description: "Заказ доставлен" },
  partner_linked: { label: "Новый партнёр", description: "Партнёр связан с профилем" },
  review_requested: { label: "Запрос отзыва", description: "Просьба оставить отзыв" },
  payment_received: { label: "Платёж получен", description: "Оплата прошла успешно" },
};

const MANDATORY_EVENT_TYPES: NotificationEventType[] = [
  "taxi_request_reminder",
  "date_followup",
  "inactivity_reengagement",
  "frequent_flowers_upsell",
  "cart_abandoned_day1",
  "cart_abandoned_day3",
  "status_changed",
  "courier_assigned",
  "safety_feature_activated",
  "delivery_started",
  "delivery_completed",
  "review_requested",
  "payment_received",
];

const TOGGLEABLE_EVENT_TYPES: NotificationEventType[] = [
  "scenario_started",
  "order_in_transit",
  "taxi_request_pending",
  "security_settings_changed",
  "wishlist_item_added",
  "date_reminder",
  "partner_linked",
];

interface NotificationPreferencesResponse {
  preferences: UserNotificationPreference[];
  isPaused: boolean;
  pausedAt: string | null;
}

export function NotificationSettings() {
  const { toast } = useToast();
  const { user } = useAuth();
  const [localPrefs, setLocalPrefs] = useState<Map<NotificationEventType, boolean>>(new Map());
  
  const isAdmin = user?.email === ADMIN_EMAIL;

  const { data: prefsData, isLoading: prefsLoading } = useQuery<NotificationPreferencesResponse>({
    queryKey: ["/api/notification-preferences"],
  });

  useEffect(() => {
    if (prefsData?.preferences) {
      const map = new Map<NotificationEventType, boolean>();
      prefsData.preferences.forEach((pref) => {
        map.set(pref.eventType as NotificationEventType, pref.telegramEnabled ?? true);
      });
      setLocalPrefs(map);
    }
  }, [prefsData?.preferences]);

  const updatePrefMutation = useMutation({
    mutationFn: async ({ eventType, telegram }: { eventType: NotificationEventType; telegram: boolean }) => {
      const res = await apiRequest("PATCH", `/api/notification-preferences/${eventType}`, { telegram });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notification-preferences"] });
    },
  });

  const pauseMutation = useMutation({
    mutationFn: async (paused: boolean) => {
      const res = await apiRequest("POST", "/api/notification-preferences/pause", { paused });
      return res.json();
    },
    onSuccess: (_, paused) => {
      queryClient.invalidateQueries({ queryKey: ["/api/notification-preferences"] });
      toast({
        title: paused ? "Уведомления приостановлены" : "Уведомления возобновлены",
        description: paused ? "Вы не будете получать уведомления в Telegram" : "Уведомления в Telegram снова активны",
      });
    },
  });

  const testNotificationMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/test-notification");
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Тестовое уведомление отправлено",
        description: "Проверьте Telegram-бот для просмотра результата",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось отправить тестовое уведомление",
        variant: "destructive",
      });
    },
  });

  const handleToggle = (eventType: NotificationEventType, value: boolean) => {
    setLocalPrefs(new Map(localPrefs).set(eventType, value));
    updatePrefMutation.mutate({ eventType, telegram: value });
  };

  const getPref = (eventType: NotificationEventType) => {
    return localPrefs.get(eventType) ?? true;
  };

  if (prefsLoading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  const isPaused = prefsData?.isPaused ?? false;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-cormorant flex items-center gap-2">
                {isPaused ? <BellOff className="h-5 w-5 text-muted-foreground" /> : <Bell className="h-5 w-5" />}
                Настройки уведомлений
              </CardTitle>
              <CardDescription className="flex items-center gap-2 mt-1">
                <SiTelegram className="h-4 w-4 text-[#0088cc]" />
                Все уведомления отправляются в Telegram
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant={isPaused ? "default" : "outline"}
                size="sm"
                onClick={() => pauseMutation.mutate(!isPaused)}
                disabled={pauseMutation.isPending}
                data-testid="button-pause-notifications"
              >
                {pauseMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : isPaused ? (
                  <Bell className="h-4 w-4 mr-2" />
                ) : (
                  <BellOff className="h-4 w-4 mr-2" />
                )}
                {isPaused ? "Возобновить все" : "Приостановить все"}
              </Button>
              {isAdmin && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => testNotificationMutation.mutate()}
                  disabled={testNotificationMutation.isPending}
                  data-testid="button-test-notification"
                >
                  {testNotificationMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Тест
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        {isPaused && (
          <div className="mx-6 mb-4 p-3 bg-muted rounded-md text-sm text-muted-foreground">
            Все уведомления приостановлены. Нажмите «Возобновить все», чтобы снова получать уведомления в Telegram.
          </div>
        )}

        <CardContent className={isPaused ? "opacity-50 pointer-events-none" : ""}>
          <div className="space-y-1">
            <div className="grid grid-cols-[1fr_auto] gap-4 items-center py-2 text-xs text-muted-foreground font-medium">
              <div>Тип события</div>
              <div className="flex items-center gap-1 justify-center w-20">
                <SiTelegram className="h-3 w-3" />
                Telegram
              </div>
            </div>
            <Separator />
            {TOGGLEABLE_EVENT_TYPES.map((eventType) => {
              const pref = getPref(eventType);
              const info = EVENT_TYPE_LABELS[eventType];
              return (
                <div
                  key={eventType}
                  className="grid grid-cols-[1fr_auto] gap-4 items-center py-3 border-b border-border/50 last:border-0"
                >
                  <div>
                    <p className="text-sm font-medium">{info.label}</p>
                    <p className="text-xs text-muted-foreground">{info.description}</p>
                  </div>
                  <div className="flex justify-center w-20">
                    <Switch
                      checked={pref}
                      onCheckedChange={(v) => handleToggle(eventType, v)}
                      data-testid={`switch-${eventType}-telegram`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
