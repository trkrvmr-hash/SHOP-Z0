import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart, Minus, Plus, ChevronLeft, Truck, Shield, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Product, CartItemWithProduct, Favorite } from "@shared/schema";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const [cartOpen, setCartOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();

  const { data: product, isLoading: productLoading } = useQuery<Product>({
    queryKey: ["/api/products", id],
  });

  const { data: cartItems = [] } = useQuery<CartItemWithProduct[]>({
    queryKey: ["/api/cart"],
    enabled: isAuthenticated,
  });

  const { data: favorites = [] } = useQuery<Favorite[]>({
    queryKey: ["/api/favorites"],
    enabled: isAuthenticated,
  });

  const favoriteIds = favorites.map((f) => f.productId);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const isFavorite = id ? favoriteIds.includes(id) : false;

  const addToCartMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", "/api/cart", { productId: id, quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({ title: "Товар добавлен в корзину" });
      setCartOpen(true);
    },
    onError: () => {
      if (!isAuthenticated) {
        toast({ 
          title: "Необходимо войти", 
          description: "Войдите, чтобы добавлять товары в корзину",
          variant: "destructive" 
        });
      }
    },
  });

  const toggleFavoriteMutation = useMutation({
    mutationFn: async () => {
      if (isFavorite) {
        return apiRequest("DELETE", `/api/favorites/${id}`);
      } else {
        return apiRequest("POST", "/api/favorites", { productId: id });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites"] });
      toast({ title: isFavorite ? "Удалено из избранного" : "Добавлено в избранное" });
    },
    onError: () => {
      if (!isAuthenticated) {
        toast({ 
          title: "Необходимо войти", 
          description: "Войдите, чтобы сохранять в избранное",
          variant: "destructive" 
        });
      }
    },
  });

  const updateCartMutation = useMutation({
    mutationFn: async ({ itemId, quantity }: { itemId: string; quantity: number }) => {
      return apiRequest("PATCH", `/api/cart/${itemId}`, { quantity });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
  });

  const removeFromCartMutation = useMutation({
    mutationFn: async (itemId: string) => {
      return apiRequest("DELETE", `/api/cart/${itemId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
  });

  if (productLoading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar cartCount={cartCount} favoritesCount={favoriteIds.length} onCartClick={() => setCartOpen(true)} />
        <main className="flex-1 container mx-auto px-4 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <Skeleton className="aspect-square rounded-md" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-6 w-1/4" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar cartCount={cartCount} favoritesCount={favoriteIds.length} onCartClick={() => setCartOpen(true)} />
        <main className="flex-1 container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Товар не найден</h1>
          <Button onClick={() => setLocation("/catalog")}>Вернуться в каталог</Button>
        </main>
        <Footer />
      </div>
    );
  }

  const hasDiscount = product.compareAtPrice && parseFloat(product.compareAtPrice) > parseFloat(product.price);
  const discountPercent = hasDiscount
    ? Math.round((1 - parseFloat(product.price) / parseFloat(product.compareAtPrice!)) * 100)
    : 0;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar 
        cartCount={cartCount} 
        favoritesCount={favoriteIds.length} 
        onCartClick={() => setCartOpen(true)} 
      />

      <main className="flex-1 container mx-auto px-4 py-8">
        <Button
          variant="ghost"
          className="mb-6 gap-2"
          onClick={() => setLocation("/catalog")}
          data-testid="button-back"
        >
          <ChevronLeft className="h-4 w-4" />
          Назад в каталог
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                <span className="text-8xl font-serif">{product.name.charAt(0)}</span>
              </div>
            )}
            {hasDiscount && (
              <Badge variant="destructive" className="absolute top-4 left-4 text-sm">
                -{discountPercent}%
              </Badge>
            )}
          </div>

          <div className="space-y-6">
            <div>
              <h1 className="font-serif text-3xl md:text-4xl font-bold mb-4" data-testid="text-product-title">
                {product.name}
              </h1>
              
              <div className="flex items-center gap-4 mb-4">
                <span className="text-3xl font-bold text-foreground" data-testid="text-product-price">
                  {parseFloat(product.price).toLocaleString("ru-RU")} ₽
                </span>
                {hasDiscount && (
                  <span className="text-xl text-muted-foreground line-through">
                    {parseFloat(product.compareAtPrice!).toLocaleString("ru-RU")} ₽
                  </span>
                )}
              </div>

              {product.stock !== null && product.stock > 0 ? (
                <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                  В наличии: {product.stock} шт.
                </Badge>
              ) : (
                <Badge variant="secondary" className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
                  Нет в наличии
                </Badge>
              )}
            </div>

            {product.description && (
              <div>
                <h3 className="font-semibold mb-2">Описание</h3>
                <p className="text-muted-foreground">{product.description}</p>
              </div>
            )}

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                  data-testid="button-quantity-decrease"
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-12 text-center text-lg font-medium">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(quantity + 1)}
                  disabled={quantity >= (product.stock || 99)}
                  data-testid="button-quantity-increase"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                size="lg"
                className="flex-1"
                onClick={() => addToCartMutation.mutate()}
                disabled={product.stock === 0 || addToCartMutation.isPending}
                data-testid="button-add-to-cart"
              >
                {addToCartMutation.isPending ? "Добавление..." : "Добавить в корзину"}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className={`gap-2 ${isFavorite ? "text-primary" : ""}`}
                onClick={() => toggleFavoriteMutation.mutate()}
                data-testid="button-toggle-favorite"
              >
                <Heart className={`h-5 w-5 ${isFavorite ? "fill-current" : ""}`} />
                {isFavorite ? "В избранном" : "В избранное"}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 border-t">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/10 text-primary">
                  <Truck className="h-5 w-5" />
                </div>
                <div className="text-sm">
                  <p className="font-medium">Доставка</p>
                  <p className="text-muted-foreground">1-3 дня</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/10 text-primary">
                  <Shield className="h-5 w-5" />
                </div>
                <div className="text-sm">
                  <p className="font-medium">Гарантия</p>
                  <p className="text-muted-foreground">Качества</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full bg-primary/10 text-primary">
                  <RotateCcw className="h-5 w-5" />
                </div>
                <div className="text-sm">
                  <p className="font-medium">Возврат</p>
                  <p className="text-muted-foreground">14 дней</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(itemId, qty) => updateCartMutation.mutate({ itemId, quantity: qty })}
        onRemoveItem={(itemId) => removeFromCartMutation.mutate(itemId)}
        onCheckout={() => {
          setCartOpen(false);
          setLocation("/checkout");
        }}
      />
    </div>
  );
}
