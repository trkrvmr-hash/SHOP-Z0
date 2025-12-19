import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { ChevronLeft, CreditCard, ShoppingBag } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { CartItemWithProduct, Favorite } from "@shared/schema";

const checkoutSchema = z.object({
  recipientName: z.string().min(2, "Введите имя получателя"),
  shippingPhone: z.string().min(10, "Введите корректный номер телефона"),
  shippingCity: z.string().min(2, "Введите город"),
  shippingAddress: z.string().min(5, "Введите полный адрес"),
  notes: z.string().optional(),
});

type CheckoutFormData = z.infer<typeof checkoutSchema>;

export default function Checkout() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);

  const form = useForm<CheckoutFormData>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      recipientName: "",
      shippingPhone: "",
      shippingCity: "",
      shippingAddress: "",
      notes: "",
    },
  });

  const { data: cartItems = [], isLoading: cartLoading } = useQuery<CartItemWithProduct[]>({
    queryKey: ["/api/cart"],
    enabled: isAuthenticated,
  });

  const { data: favorites = [] } = useQuery<Favorite[]>({
    queryKey: ["/api/favorites"],
    enabled: isAuthenticated,
  });

  const favoriteIds = favorites.map((f) => f.productId);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce((sum, item) => {
    return sum + parseFloat(item.product.price) * item.quantity;
  }, 0);
  const shipping = subtotal > 5000 ? 0 : 500;
  const total = subtotal + shipping;

  const createOrderMutation = useMutation({
    mutationFn: async (data: CheckoutFormData) => {
      return apiRequest("POST", "/api/orders", {
        ...data,
        totalAmount: total.toString(),
      });
    },
    onSuccess: async (response) => {
      const order = await response.json();
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({ title: "Заказ создан! Переход к оплате..." });
      setLocation(`/order-success/${order.id}`);
    },
    onError: () => {
      toast({ 
        title: "Ошибка",
        description: "Не удалось создать заказ. Попробуйте снова.",
        variant: "destructive" 
      });
      setIsProcessing(false);
    },
  });

  const onSubmit = (data: CheckoutFormData) => {
    setIsProcessing(true);
    createOrderMutation.mutate(data);
  };

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar cartCount={0} favoritesCount={0} onCartClick={() => {}} />
        <main className="flex-1 container mx-auto px-4 py-16 text-center">
          <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
          <h1 className="text-2xl font-bold mb-4">Оформление заказа</h1>
          <p className="text-muted-foreground mb-6">
            Войдите, чтобы оформить заказ
          </p>
          <a href="/api/login">
            <Button data-testid="button-login-checkout">Войти</Button>
          </a>
        </main>
        <Footer />
      </div>
    );
  }

  const isLoading = authLoading || cartLoading;

  if (!isLoading && cartItems.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar cartCount={0} favoritesCount={favoriteIds.length} onCartClick={() => {}} />
        <main className="flex-1 container mx-auto px-4 py-16 text-center">
          <ShoppingBag className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
          <h1 className="text-2xl font-bold mb-4">Корзина пуста</h1>
          <p className="text-muted-foreground mb-6">
            Добавьте товары для оформления заказа
          </p>
          <Button onClick={() => setLocation("/catalog")} data-testid="button-shop">
            Перейти в каталог
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        cartCount={cartCount}
        favoritesCount={favoriteIds.length}
        onCartClick={() => {}}
      />

      <main className="flex-1 container mx-auto px-4 py-8">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => setLocation("/catalog")}
          data-testid="button-back-to-catalog"
        >
          <ChevronLeft className="h-4 w-4" />
          Вернуться в каталог
        </Button>

        <h1 className="font-serif text-3xl font-bold mb-8">Оформление заказа</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Данные для доставки</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="recipientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Имя получателя</FormLabel>
                          <FormControl>
                            <Input placeholder="Иван Иванов" {...field} data-testid="input-recipient-name" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="shippingPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Телефон</FormLabel>
                          <FormControl>
                            <Input placeholder="+7 (999) 123-45-67" {...field} data-testid="input-phone" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="shippingCity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Город</FormLabel>
                          <FormControl>
                            <Input placeholder="Москва" {...field} data-testid="input-city" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="shippingAddress"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Адрес доставки</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="ул. Примерная, д. 1, кв. 1" 
                              {...field} 
                              data-testid="input-address"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Комментарий к заказу (необязательно)</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Дополнительные пожелания..." 
                              {...field} 
                              data-testid="input-notes"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button 
                      type="submit" 
                      size="lg" 
                      className="w-full gap-2"
                      disabled={isProcessing}
                      data-testid="button-place-order"
                    >
                      <CreditCard className="h-5 w-5" />
                      {isProcessing ? "Обработка..." : "Оформить заказ"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Ваш заказ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoading ? (
                  <div className="space-y-4">
                    {[...Array(2)].map((_, i) => (
                      <div key={i} className="flex gap-4">
                        <Skeleton className="h-16 w-16 rounded" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-4 w-1/4" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    {cartItems.map((item) => (
                      <div key={item.id} className="flex gap-4">
                        <div className="h-16 w-16 rounded overflow-hidden bg-muted flex-shrink-0">
                          {item.product.imageUrl ? (
                            <img
                              src={item.product.imageUrl}
                              alt={item.product.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                              {item.product.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{item.product.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {item.quantity} x {parseFloat(item.product.price).toLocaleString("ru-RU")} ₽
                          </p>
                        </div>
                        <p className="text-sm font-medium">
                          {(parseFloat(item.product.price) * item.quantity).toLocaleString("ru-RU")} ₽
                        </p>
                      </div>
                    ))}
                  </>
                )}

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Товары ({cartCount})</span>
                    <span>{subtotal.toLocaleString("ru-RU")} ₽</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Доставка</span>
                    <span>{shipping === 0 ? "Бесплатно" : `${shipping.toLocaleString("ru-RU")} ₽`}</span>
                  </div>
                  {shipping > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Бесплатная доставка от 5 000 ₽
                    </p>
                  )}
                </div>

                <Separator />

                <div className="flex justify-between text-lg font-bold">
                  <span>Итого</span>
                  <span data-testid="text-checkout-total">{total.toLocaleString("ru-RU")} ₽</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
