import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

export function HeroSection() {
  return (
    <section className="relative min-h-[70vh] flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-background via-background/95 to-background" />
      
      <div 
        className="absolute inset-0 opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 25% 25%, hsl(var(--primary) / 0.3) 0%, transparent 50%),
                           radial-gradient(circle at 75% 75%, hsl(var(--primary) / 0.2) 0%, transparent 50%)`,
        }}
      />

      <div className="container relative z-10 px-4 py-20 text-center">
        <span className="inline-block mb-4 text-sm font-medium tracking-widest text-primary uppercase">
          Изысканные подарки
        </span>
        
        <h1 className="font-serif text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6">
          <span className="block">Подарки с</span>
          <span className="block text-primary">особым смыслом</span>
        </h1>

        <p className="max-w-2xl mx-auto text-lg md:text-xl text-muted-foreground mb-10">
          Aethel — это место, где каждый подарок становится незабываемым. 
          Элегантные товары от лучших партнёров для особенных моментов.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/catalog">
            <Button size="lg" className="min-w-[200px] gap-2" data-testid="button-hero-catalog">
              Смотреть каталог
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link href="/about">
            <Button variant="outline" size="lg" className="min-w-[200px]" data-testid="button-hero-about">
              Узнать больше
            </Button>
          </Link>
        </div>

        <div className="mt-16 grid grid-cols-3 gap-8 max-w-xl mx-auto">
          <div className="text-center">
            <p className="text-3xl font-bold text-foreground">500+</p>
            <p className="text-sm text-muted-foreground">Товаров</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-foreground">50+</p>
            <p className="text-sm text-muted-foreground">Партнёров</p>
          </div>
          <div className="text-center">
            <p className="text-3xl font-bold text-foreground">10K+</p>
            <p className="text-sm text-muted-foreground">Клиентов</p>
          </div>
        </div>
      </div>
    </section>
  );
}
