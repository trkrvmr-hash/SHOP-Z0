import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Heart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { FavoriteWithProduct, CartItemWithProduct } from "@shared/schema";

export default function Favorites() {
  const [, setLocation] = useLocation();
  const [cartOpen, setCartOpen] = useState(false);
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const { data: favorites = [], isLoading: favoritesLoading } = useQuery<FavoriteWithProduct[]>({
    queryKey: ["/api/favorites/full"],
    enabled: isAuthenticated,
  });

  const { data: cartItems = [] } = useQuery<CartItemWithProduct[]>({
    queryKey: ["/api/cart"],
    enabled: isAuthenticated,
  });

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const favoriteIds = favorites.map((f) => f.productId);

  const removeFavoriteMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest("DELETE", `/api/favorites/${productId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/favorites"] });
      queryClient.invalidateQueries({ queryKey: ["/api/favorites/full"] });
      toast({ title: "Удалено из избранного" });
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: async (productId: string) => {
      return apiRequest("POST", "/api/cart", { productId, quantity: 1 });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({ title: "Товар добавлен в корзину" });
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

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar cartCount={0} favoritesCount={0} onCartClick={() => {}} />
        <main className="flex-1 container mx-auto px-4 py-16 text-center">
          <Heart className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
          <h1 className="text-2xl font-bold mb-4">Избранное</h1>
          <p className="text-muted-foreground mb-6">
            Войдите, чтобы сохранять понравившиеся товары
          </p>
          <a href="/api/login">
            <Button data-testid="button-login-favorites">Войти</Button>
          </a>
        </main>
        <Footer />
      </div>
    );
  }

  const isLoading = authLoading || favoritesLoading;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar
        cartCount={cartCount}
        favoritesCount={favoriteIds.length}
        onCartClick={() => setCartOpen(true)}
      />

      <main className="flex-1 container mx-auto px-4 py-8">
        <h1 className="font-serif text-3xl font-bold mb-2">Избранное</h1>
        <p className="text-muted-foreground mb-8">
          {favorites.length} {favorites.length === 1 ? "товар" : "товаров"}
        </p>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="aspect-[4/5] rounded-md" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-6 w-1/3" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
        ) : favorites.length === 0 ? (
          <div className="text-center py-16">
            <Heart className="h-16 w-16 text-muted-foreground mx-auto mb-6" />
            <p className="text-xl font-medium mb-2">Список избранного пуст</p>
            <p className="text-muted-foreground mb-6">
              Нажмите на сердечко на карточке товара, чтобы добавить его сюда
            </p>
            <Button onClick={() => setLocation("/catalog")} data-testid="button-browse-catalog">
              Перейти в каталог
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {favorites.map((fav) => (
              <ProductCard
                key={fav.id}
                product={fav.product}
                isFavorite={true}
                onToggleFavorite={(id) => removeFavoriteMutation.mutate(id)}
                onAddToCart={(id) => addToCartMutation.mutate(id)}
                onClick={(id) => setLocation(`/product/${id}`)}
              />
            ))}
          </div>
        )}
      </main>

      <Footer />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={(itemId, quantity) =>
          updateCartMutation.mutate({ itemId, quantity })
        }
        onRemoveItem={(itemId) => removeFromCartMutation.mutate(itemId)}
        onCheckout={() => {
          setCartOpen(false);
          setLocation("/checkout");
        }}
      />
    </div>
  );
}
