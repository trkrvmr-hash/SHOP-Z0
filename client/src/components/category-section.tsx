import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { Category } from "@shared/schema";
import { Gift, Gem, Heart, Sparkles, Crown, Star } from "lucide-react";

interface CategorySectionProps {
  categories: Category[];
  isLoading?: boolean;
}

const categoryIcons: Record<string, React.ElementType> = {
  jewelry: Gem,
  gifts: Gift,
  romantic: Heart,
  luxury: Crown,
  special: Sparkles,
  default: Star,
};

export function CategorySection({ categories, isLoading = false }: CategorySectionProps) {
  if (isLoading) {
    return (
      <section className="py-16 md:py-24">
        <div className="container px-4">
          <div className="text-center mb-10">
            <Skeleton className="h-8 w-48 mx-auto mb-2" />
            <Skeleton className="h-5 w-64 mx-auto" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-md" />
            ))}
          </div>
        </div>
      </section>
    );
  }

  const displayCategories = categories.length > 0 ? categories : [
    { id: "1", name: "Украшения", slug: "jewelry", description: null, imageUrl: null, createdAt: null },
    { id: "2", name: "Подарки", slug: "gifts", description: null, imageUrl: null, createdAt: null },
    { id: "3", name: "Романтика", slug: "romantic", description: null, imageUrl: null, createdAt: null },
    { id: "4", name: "Люкс", slug: "luxury", description: null, imageUrl: null, createdAt: null },
    { id: "5", name: "Особые", slug: "special", description: null, imageUrl: null, createdAt: null },
    { id: "6", name: "Популярное", slug: "popular", description: null, imageUrl: null, createdAt: null },
  ];

  return (
    <section className="py-16 md:py-24">
      <div className="container px-4">
        <div className="text-center mb-10">
          <h2 className="font-serif text-3xl md:text-4xl font-bold mb-2">
            Категории
          </h2>
          <p className="text-muted-foreground">
            Найдите идеальный подарок в нашем каталоге
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {displayCategories.map((category) => {
            const Icon = categoryIcons[category.slug] || categoryIcons.default;
            
            return (
              <Link key={category.id} href={`/catalog?category=${category.slug}`}>
                <Card 
                  className="group hover-elevate cursor-pointer transition-all duration-200"
                  data-testid={`card-category-${category.slug}`}
                >
                  <CardContent className="flex flex-col items-center justify-center aspect-square p-6 text-center">
                    <div className="mb-4 p-4 rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon className="h-8 w-8" />
                    </div>
                    <span className="font-medium text-sm">{category.name}</span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
