import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./product-card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight } from "lucide-react";
import type { Product } from "@shared/schema";

interface FeaturedProductsProps {
  products: Product[];
  favorites: string[];
  isLoading?: boolean;
  onToggleFavorite: (productId: string) => void;
  onAddToCart: (productId: string) => void;
  onProductClick: (productId: string) => void;
}

export function FeaturedProducts({
  products,
  favorites,
  isLoading = false,
  onToggleFavorite,
  onAddToCart,
  onProductClick,
}: FeaturedProductsProps) {
  if (isLoading) {
    return (
      <section className="py-16 md:py-24">
        <div className="container px-4">
          <div className="flex items-center justify-between mb-8">
            <div>
              <Skeleton className="h-8 w-48 mb-2" />
              <Skeleton className="h-5 w-64" />
            </div>
          </div>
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
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="py-16 md:py-24 bg-card/50">
      <div className="container px-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-10">
          <div>
            <h2 className="font-serif text-3xl md:text-4xl font-bold mb-2">
              Популярные товары
            </h2>
            <p className="text-muted-foreground">
              Самые востребованные подарки этого сезона
            </p>
          </div>
          <Link href="/catalog">
            <Button variant="outline" className="gap-2" data-testid="button-view-all">
              Смотреть все
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.slice(0, 8).map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isFavorite={favorites.includes(product.id)}
              onToggleFavorite={onToggleFavorite}
              onAddToCart={onAddToCart}
              onClick={onProductClick}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
