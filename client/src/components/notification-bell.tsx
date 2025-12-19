import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Bell, Loader2 } from "lucide-react";
import { SiTelegram } from "react-icons/si";
import type { NotificationLogEntry, NotificationEventType } from "@shared/schema";

const EVENT_TYPE_LABELS: Record<NotificationEventType, string> = {
  scenario_started: "Сценарий начат",
  order_in_transit: "Заказ в пути",
  taxi_request_pending: "Запрос такси",
  taxi_request_reminder: "Напоминание о такси",
  date_followup: "После свидания",
  security_settings_changed: "Безопасность",
  inactivity_reengagement: "Реактивация",
  frequent_flowers_upsell: "Aethel Flora",
  cart_abandoned_day1: "Брошенная корзина",
  cart_abandoned_day3: "Брошенная корзина",
  status_changed: "Изменение статуса",
  courier_assigned: "Назначен курьер",
  safety_feature_activated: "Безопасность",
  wishlist_item_added: "Вишлист",
  date_reminder: "Напоминание",
  delivery_started: "Начало доставки",
  delivery_completed: "Доставка завершена",
  partner_linked: "Новый партнёр",
  review_requested: "Запрос отзыва",
  payment_received: "Платёж получен",
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);

  const { data: historyData, isLoading } = useQuery<NotificationLogEntry[]>({
    queryKey: ["/api/notification-history"],
    enabled: open,
  });

  const unreadCount = 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          data-testid="button-notification-bell"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center">
              {unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="p-3 border-b flex items-center justify-between gap-2">
          <h4 className="font-medium text-sm">История уведомлений</h4>
          <Badge variant="outline" className="text-xs flex items-center gap-1">
            <SiTelegram className="h-3 w-3" />
            Telegram
          </Badge>
        </div>
        <ScrollArea className="h-[300px]">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : historyData && historyData.length > 0 ? (
            <div className="divide-y">
              {historyData.map((log) => (
                <div
                  key={log.id}
                  className="p-3 hover-elevate"
                  data-testid={`notification-item-${log.id}`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <Badge
                      variant={log.status === "success" ? "secondary" : "destructive"}
                      className="text-xs"
                    >
                      {log.status === "success" ? "Доставлено" : "Ошибка"}
                    </Badge>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {log.sentAt ? formatDate(log.sentAt.toString()) : "—"}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">
                    {EVENT_TYPE_LABELS[log.eventType as NotificationEventType] || log.eventType}
                  </p>
                  <p className="text-sm line-clamp-2">{log.bodySummary}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center px-4">
              <Bell className="h-8 w-8 text-muted-foreground/50 mb-2" />
              <p className="text-sm text-muted-foreground">
                История уведомлений пуста
              </p>
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
