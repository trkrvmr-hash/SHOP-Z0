import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@shared/schema";

interface ProductCardProps {
  product: Product;
  isFavorite?: boolean;
  onToggleFavorite?: (productId: string) => void;
  onAddToCart?: (productId: string) => void;
  onClick?: (productId: string) => void;
}

export function ProductCard({
  product,
  isFavorite = false,
  onToggleFavorite,
  onAddToCart,
  onClick,
}: ProductCardProps) {
  const hasDiscount = product.compareAtPrice && parseFloat(product.compareAtPrice) > parseFloat(product.price);
  const discountPercent = hasDiscount
    ? Math.round((1 - parseFloat(product.price) / parseFloat(product.compareAtPrice!)) * 100)
    : 0;

  return (
    <Card 
      className="group overflow-visible cursor-pointer transition-transform duration-200 hover:scale-[1.02]"
      onClick={() => onClick?.(product.id)}
      data-testid={`card-product-${product.id}`}
    >
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-md bg-muted">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-muted-foreground">
            <span className="text-4xl font-serif">{product.name.charAt(0)}</span>
          </div>
        )}

        <Button
          variant="ghost"
          size="icon"
          className={`absolute top-2 right-2 bg-background/80 backdrop-blur-sm ${
            isFavorite ? "text-primary" : "text-muted-foreground"
          }`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite?.(product.id);
          }}
          data-testid={`button-favorite-${product.id}`}
        >
          <Heart className={`h-5 w-5 ${isFavorite ? "fill-current" : ""}`} />
        </Button>

        {hasDiscount && (
          <Badge variant="destructive" className="absolute top-2 left-2">
            -{discountPercent}%
          </Badge>
        )}

        {product.isFeatured && (
          <Badge variant="secondary" className="absolute bottom-2 left-2">
            Хит
          </Badge>
        )}
      </div>

      <CardContent className="p-4">
        <h3 className="font-medium text-foreground line-clamp-2 mb-2" data-testid={`text-product-name-${product.id}`}>
          {product.name}
        </h3>

        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg font-bold text-foreground" data-testid={`text-product-price-${product.id}`}>
            {parseFloat(product.price).toLocaleString("ru-RU")} ₽
          </span>
          {hasDiscount && (
            <span className="text-sm text-muted-foreground line-through">
              {parseFloat(product.compareAtPrice!).toLocaleString("ru-RU")} ₽
            </span>
          )}
        </div>

        <Button
          className="w-full"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onAddToCart?.(product.id);
          }}
          disabled={product.stock === 0}
          data-testid={`button-add-to-cart-${product.id}`}
        >
          {product.stock === 0 ? "Нет в наличии" : "В корзину"}
        </Button>
      </CardContent>
    </Card>
  );
}
