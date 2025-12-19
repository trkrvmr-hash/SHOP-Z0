import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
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
import { ShoppingCart, Plus, Minus, Trash2, ShoppingBag, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import type { ExperienceOption } from "@shared/schema";

interface CartTotalData {
  itemCount: number;
  total: string;
  hasDraftSession: boolean;
  draftSessionId: string | null;
}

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

const categoryLabels: Record<string, string> = {
  dress: "Одежда",
  flowers: "Цветы",
  restaurant: "Ресторан",
  activity: "Активность",
  transport: "Транспорт",
  card: "Открытка",
};

export function CartIcon() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const { data: cartTotalData } = useQuery<CartTotalData>({
    queryKey: ["/api/cart/total"],
    enabled: isAuthenticated,
    refetchInterval: 30000,
  });

  const sessionId = cartTotalData?.draftSessionId;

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
      queryClient.invalidateQueries({ queryKey: ["/api/cart/total"] });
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
      queryClient.invalidateQueries({ queryKey: ["/api/cart/total"] });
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

  const handleCheckout = () => {
    setIsOpen(false);
    setLocation("/patron");
  };

  if (!isAuthenticated) {
    return null;
  }

  const itemCount = cartTotalData?.itemCount || 0;
  const items = cartData?.items || [];

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          data-testid="button-cart"
        >
          <ShoppingCart className="h-5 w-5" />
          {itemCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-5 min-w-5 flex items-center justify-center p-0 text-xs"
            >
              {itemCount > 99 ? "99+" : itemCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md flex flex-col">
        <SheetHeader>
          <SheetTitle className="font-serif flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Корзина
          </SheetTitle>
        </SheetHeader>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
            <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mb-4" />
            <p className="text-lg font-medium text-muted-foreground">В корзине пусто</p>
            <p className="text-sm text-muted-foreground/70 mt-2">
              Добавьте позиции из каталога
            </p>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-6 px-6">
              <div className="space-y-4 py-4">
                {items.map((item) => {
                  const isStoryItem = item.optionId?.startsWith("story:");
                  const customizations = item.customizations as { title?: string; mood?: string } | null;
                  const itemTitle = isStoryItem && customizations?.title 
                    ? customizations.title 
                    : (item.option?.name || "Позиция");
                  const itemCategory = isStoryItem && customizations?.mood
                    ? customizations.mood
                    : (categoryLabels[item.option?.category || ""] || item.option?.category);
                  
                  return (
                  <div
                    key={item.id}
                    className="flex gap-4 p-3 rounded-lg border bg-card"
                    data-testid={`cart-item-${item.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{itemTitle}</p>
                      <p className="text-xs text-muted-foreground">
                        {itemCategory}
                      </p>
                      <p className="text-sm font-medium mt-1">
                        {parseFloat(item.priceAtSelection).toLocaleString("ru-RU")} ₽
                      </p>
                    </div>
                    <div className="flex flex-col items-end justify-between">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={() => removeItemMutation.mutate(item.id)}
                        disabled={removeItemMutation.isPending}
                        data-testid={`button-remove-item-${item.id}`}
                      >
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantityMutation.mutate({ 
                            itemId: item.id, 
                            quantity: Math.max(1, (item.quantity || 1) - 1) 
                          })}
                          disabled={updateQuantityMutation.isPending || (item.quantity || 1) <= 1}
                          data-testid={`button-decrease-${item.id}`}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm">{item.quantity || 1}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => updateQuantityMutation.mutate({ 
                            itemId: item.id, 
                            quantity: (item.quantity || 1) + 1 
                          })}
                          disabled={updateQuantityMutation.isPending}
                          data-testid={`button-increase-${item.id}`}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            </ScrollArea>

            <div className="border-t pt-4 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Подытог</span>
                  <span>{parseFloat(cartData?.subtotal || "0").toLocaleString("ru-RU")} ₽</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Сервисный сбор</span>
                  <span>{parseFloat(cartData?.serviceFee || "0").toLocaleString("ru-RU")} ₽</span>
                </div>
                <Separator />
                <div className="flex justify-between font-medium">
                  <span>Итого</span>
                  <span className="text-lg">{parseFloat(cartData?.total || "0").toLocaleString("ru-RU")} ₽</span>
                </div>
              </div>
              
              <Button
                className="w-full"
                size="lg"
                onClick={handleCheckout}
                data-testid="button-checkout"
              >
                ОФОРМИТЬ
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
