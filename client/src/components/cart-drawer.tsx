import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShoppingCart, Plus, Minus, Trash2, ArrowRight, X } from "lucide-react";
import type { ExperienceOption } from "@shared/schema";

interface CartItem {
  id: string;
  sessionId: string;
  optionId: string;
  quantity: number | null;
  priceAtSelection: string;
  phase: "cart" | "committed";
  customizations: unknown;
  notes: string | null;
  createdAt: Date | null;
  option: ExperienceOption;
}

interface CartData {
  items: CartItem[];
  itemCount: number;
  subtotal: string;
  serviceFee: string;
  total: string;
}

interface CartDrawerProps {
  sessionId: string | null;
  onCheckout?: () => void;
}

const categoryLabels: Record<string, string> = {
  dress: "Одежда",
  flowers: "Цветы",
  restaurant: "Ресторан",
  activity: "Активность",
  transport: "Транспорт",
  card: "Открытка",
};

export function CartDrawer({ sessionId, onCheckout }: CartDrawerProps) {
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const { data: cartData, isLoading } = useQuery<CartData>({
    queryKey: ["/api/cart", sessionId],
    enabled: !!sessionId && isOpen,
  });

  const updateQuantityMutation = useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: string; quantity: number }) => {
      const res = await apiRequest("PATCH", `/api/cart/${sessionId}/items/${itemId}`, { quantity });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart", sessionId] });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить количество",
        variant: "destructive",
      });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const res = await apiRequest("DELETE", `/api/cart/${sessionId}/items/${itemId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart", sessionId] });
      toast({
        title: "Удалено",
        description: "Позиция удалена из корзины",
      });
    },
    onError: () => {
      toast({
        title: "Ошибка",
        description: "Не удалось удалить позицию",
        variant: "destructive",
      });
    },
  });

  const clearCartMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("DELETE", `/api/cart/${sessionId}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart", sessionId] });
      toast({
        title: "Корзина очищена",
      });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/cart/${sessionId}/checkout`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart", sessionId] });
      queryClient.invalidateQueries({ queryKey: ["/api/date-sessions"] });
      setIsOpen(false);
      toast({
        title: "Переход к оплате",
        description: "Ваш заказ готов к оплате",
      });
      onCheckout?.();
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка",
        description: error.message || "Не удалось оформить заказ",
        variant: "destructive",
      });
    },
  });

  const handleQuantityChange = (itemId: string, currentQty: number, delta: number) => {
    const newQty = currentQty + delta;
    if (newQty < 1) {
      removeItemMutation.mutate(itemId);
    } else {
      updateQuantityMutation.mutate({ itemId, quantity: newQty });
    }
  };

  const itemCount = cartData?.itemCount || 0;

  if (!sessionId) {
    return null;
  }

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          size="default"
          className="relative gap-2"
          data-testid="button-cart-open"
        >
          <ShoppingCart className="h-4 w-4" />
          <span className="hidden sm:inline">Корзина</span>
          {itemCount > 0 && (
            <Badge
              variant="default"
              className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
            >
              {itemCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="flex flex-col w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Корзина
            {itemCount > 0 && (
              <Badge variant="secondary" className="ml-2">
                {itemCount} {itemCount === 1 ? "позиция" : itemCount < 5 ? "позиции" : "позиций"}
              </Badge>
            )}
          </SheetTitle>
        </SheetHeader>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-muted-foreground">Загрузка...</div>
          </div>
        ) : !cartData?.items?.length ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center px-4">
            <ShoppingCart className="h-16 w-16 text-muted-foreground/30" />
            <div>
              <p className="text-lg font-medium">Корзина пуста</p>
              <p className="text-sm text-muted-foreground">
                Добавьте позиции из каталога опций
              </p>
            </div>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4 py-4">
                {cartData.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex gap-3 p-3 rounded-md bg-muted/50"
                    data-testid={`cart-item-${item.id}`}
                  >
                    {item.option.imageUrl && (
                      <div className="w-16 h-16 rounded-md overflow-hidden flex-shrink-0">
                        <img
                          src={item.option.imageUrl}
                          alt={item.option.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-medium truncate">{item.option.name}</p>
                          <Badge variant="outline" className="mt-1">
                            {categoryLabels[item.option.category] || item.option.category}
                          </Badge>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="flex-shrink-0"
                          onClick={() => removeItemMutation.mutate(item.id)}
                          data-testid={`button-remove-item-${item.id}`}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleQuantityChange(item.id, item.quantity || 1, -1)}
                            disabled={updateQuantityMutation.isPending}
                            data-testid={`button-decrease-${item.id}`}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center font-medium">
                            {item.quantity || 1}
                          </span>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => handleQuantityChange(item.id, item.quantity || 1, 1)}
                            disabled={updateQuantityMutation.isPending}
                            data-testid={`button-increase-${item.id}`}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        <p className="font-semibold">
                          {(parseFloat(item.priceAtSelection) * (item.quantity || 1)).toLocaleString("ru-RU")} ₽
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="border-t pt-4 space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Подытог</span>
                <span>{parseFloat(cartData.subtotal).toLocaleString("ru-RU")} ₽</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Сервисный сбор (10%)</span>
                <span>{parseFloat(cartData.serviceFee).toLocaleString("ru-RU")} ₽</span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-semibold">
                <span>Итого</span>
                <span data-testid="text-cart-total">{parseFloat(cartData.total).toLocaleString("ru-RU")} ₽</span>
              </div>
            </div>

            <SheetFooter className="flex-col gap-2 sm:flex-col mt-4">
              <Button
                className="w-full gap-2"
                size="lg"
                onClick={() => checkoutMutation.mutate()}
                disabled={checkoutMutation.isPending}
                data-testid="button-checkout"
              >
                {checkoutMutation.isPending ? "Оформление..." : "Оформить заказ"}
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                className="w-full gap-2"
                onClick={() => clearCartMutation.mutate()}
                disabled={clearCartMutation.isPending}
                data-testid="button-clear-cart"
              >
                <Trash2 className="h-4 w-4" />
                Очистить корзину
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
