import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Heart, Gift, Users, Shield, Sparkles, Truck } from "lucide-react";
import { Link } from "wouter";

export default function About() {
  const features = [
    {
      icon: Gift,
      title: "Изысканные подарки",
      description: "Тщательно отобранная коллекция от лучших партнёров для особых случаев",
    },
    {
      icon: Heart,
      title: "С любовью",
      description: "Каждый товар выбран с заботой о получателе подарка",
    },
    {
      icon: Shield,
      title: "Гарантия качества",
      description: "Только оригинальные товары с гарантией подлинности",
    },
    {
      icon: Truck,
      title: "Быстрая доставка",
      description: "Доставка по всей России в кратчайшие сроки",
    },
    {
      icon: Users,
      title: "Партнёрская сеть",
      description: "Сотрудничество с проверенными магазинами и брендами",
    },
    {
      icon: Sparkles,
      title: "Уникальность",
      description: "Эксклюзивные предложения, которых нет в других магазинах",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar cartCount={0} favoritesCount={0} onCartClick={() => {}} />

      <main className="flex-1">
        <section className="py-20 md:py-32">
          <div className="container px-4 text-center">
            <span className="inline-block mb-4 text-sm font-medium tracking-widest text-primary uppercase">
              О платформе
            </span>
            <h1 className="font-serif text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
              Добро пожаловать в Aethel
            </h1>
            <p className="max-w-2xl mx-auto text-lg text-muted-foreground mb-10">
              Мы создали пространство, где каждый подарок становится особенным. 
              Aethel объединяет тех, кто дарит, с лучшими магазинами и уникальными товарами.
            </p>
          </div>
        </section>

        <section className="py-16 bg-card/50">
          <div className="container px-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, index) => (
                <Card key={index} className="text-center">
                  <CardContent className="pt-8 pb-6">
                    <div className="mb-4 mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <feature.icon className="h-8 w-8" />
                    </div>
                    <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="container px-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="font-serif text-3xl md:text-4xl font-bold mb-6">
                  Наша миссия
                </h2>
                <p className="text-muted-foreground mb-6">
                  Aethel — это не просто интернет-магазин. Это платформа, которая 
                  соединяет людей через радость дарения. Мы верим, что правильно 
                  выбранный подарок способен создать незабываемые моменты.
                </p>
                <p className="text-muted-foreground mb-6">
                  Наши партнёры — это тщательно отобранные магазины и бренды, 
                  которые разделяют наши ценности качества и внимания к деталям.
                </p>
                <Link href="/catalog">
                  <Button size="lg" data-testid="button-explore-catalog">
                    Исследовать каталог
                  </Button>
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-primary/10 rounded-lg p-8 text-center">
                  <p className="text-4xl font-bold text-primary mb-2">500+</p>
                  <p className="text-sm text-muted-foreground">Товаров</p>
                </div>
                <div className="bg-primary/10 rounded-lg p-8 text-center">
                  <p className="text-4xl font-bold text-primary mb-2">50+</p>
                  <p className="text-sm text-muted-foreground">Партнёров</p>
                </div>
                <div className="bg-primary/10 rounded-lg p-8 text-center">
                  <p className="text-4xl font-bold text-primary mb-2">10K+</p>
                  <p className="text-sm text-muted-foreground">Клиентов</p>
                </div>
                <div className="bg-primary/10 rounded-lg p-8 text-center">
                  <p className="text-4xl font-bold text-primary mb-2">98%</p>
                  <p className="text-sm text-muted-foreground">Довольных</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 bg-primary text-primary-foreground">
          <div className="container px-4 text-center">
            <h2 className="font-serif text-3xl md:text-4xl font-bold mb-6">
              Станьте частью Aethel
            </h2>
            <p className="max-w-xl mx-auto mb-8 opacity-90">
              Присоединяйтесь к нашему сообществу — как покупатель или как партнёр. 
              Вместе мы создаём особенные моменты.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/catalog">
                <Button variant="secondary" size="lg" data-testid="button-start-shopping">
                  Начать покупки
                </Button>
              </Link>
              <Link href="/partner">
                <Button variant="outline" size="lg" className="bg-transparent border-primary-foreground text-primary-foreground" data-testid="button-become-partner">
                  Стать партнёром
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
