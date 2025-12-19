import { Link } from "wouter";
import { SiVisa, SiMastercard, SiStripe } from "react-icons/si";
import { Shield, Truck, Clock } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-card border-t">
      <div className="container px-4 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-12">
          <div>
            <Link href="/">
              <span className="font-serif text-2xl font-bold tracking-tight">Aethel</span>
            </Link>
            <p className="mt-4 text-sm text-muted-foreground">
              Изысканные подарки для особенных моментов. 
              Мы соединяем лучших партнёров с теми, кто ценит качество.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Покупателям</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/catalog" className="text-muted-foreground hover:text-foreground transition-colors">
                  Каталог
                </Link>
              </li>
              <li>
                <Link href="/favorites" className="text-muted-foreground hover:text-foreground transition-colors">
                  Избранное
                </Link>
              </li>
              <li>
                <Link href="/orders" className="text-muted-foreground hover:text-foreground transition-colors">
                  Мои заказы
                </Link>
              </li>
              <li>
                <Link href="/profile" className="text-muted-foreground hover:text-foreground transition-colors">
                  Профиль
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Информация</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/about" className="text-muted-foreground hover:text-foreground transition-colors">
                  О нас
                </Link>
              </li>
              <li>
                <Link href="/delivery" className="text-muted-foreground hover:text-foreground transition-colors">
                  Доставка
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-muted-foreground hover:text-foreground transition-colors">
                  Политика конфиденциальности
                </Link>
              </li>
              <li>
                <Link href="/terms" className="text-muted-foreground hover:text-foreground transition-colors">
                  Условия использования
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4">Партнёрам</h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link href="/partner" className="text-muted-foreground hover:text-foreground transition-colors">
                  Стать партнёром
                </Link>
              </li>
              <li>
                <Link href="/store-login" className="text-muted-foreground hover:text-foreground transition-colors">
                  Вход для магазинов
                </Link>
              </li>
              <li>
                <Link href="/courier" className="text-muted-foreground hover:text-foreground transition-colors">
                  Работа курьером
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-8 border-t border-b">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-full bg-primary/10 text-primary">
              <Shield className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium text-sm">Безопасная оплата</p>
              <p className="text-xs text-muted-foreground">SSL шифрование</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-full bg-primary/10 text-primary">
              <Truck className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium text-sm">Быстрая доставка</p>
              <p className="text-xs text-muted-foreground">По всей России</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-full bg-primary/10 text-primary">
              <Clock className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium text-sm">Поддержка 24/7</p>
              <p className="text-xs text-muted-foreground">Всегда на связи</p>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Aethel. Все права защищены.
          </p>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">Мы принимаем:</span>
            <div className="flex items-center gap-2 text-muted-foreground">
              <SiVisa className="h-8 w-8" />
              <SiMastercard className="h-8 w-8" />
              <SiStripe className="h-6 w-6" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
