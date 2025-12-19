import { useParams } from "wouter";
import { Link } from "wouter";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, Package, ArrowRight } from "lucide-react";

export default function OrderSuccess() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar cartCount={0} favoritesCount={0} onCartClick={() => {}} />

      <main className="flex-1 container mx-auto px-4 py-16">
        <Card className="max-w-lg mx-auto text-center">
          <CardContent className="pt-12 pb-8">
            <div className="mb-6 mx-auto w-20 h-20 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-green-600 dark:text-green-400" />
            </div>

            <h1 className="font-serif text-3xl font-bold mb-4">
              Заказ оформлен!
            </h1>

            <p className="text-muted-foreground mb-6">
              Спасибо за ваш заказ. Мы отправили подтверждение на вашу электронную почту.
            </p>

            {id && (
              <div className="bg-muted rounded-lg p-4 mb-6">
                <p className="text-sm text-muted-foreground mb-1">Номер заказа</p>
                <p className="font-mono font-medium" data-testid="text-order-id">
                  #{id.slice(0, 8).toUpperCase()}
                </p>
              </div>
            )}

            <div className="flex items-center justify-center gap-3 text-sm text-muted-foreground mb-8">
              <Package className="h-4 w-4" />
              <span>Ожидаемая доставка: 1-3 рабочих дня</span>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/profile">
                <Button variant="outline" className="gap-2" data-testid="button-view-orders">
                  <Package className="h-4 w-4" />
                  Мои заказы
                </Button>
              </Link>
              <Link href="/catalog">
                <Button className="gap-2" data-testid="button-continue-shopping">
                  Продолжить покупки
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
