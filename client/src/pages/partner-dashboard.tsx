import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  BarChart3, 
  Package, 
  Wallet, 
  Star, 
  Settings, 
  ShoppingCart, 
  TrendingUp, 
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  Heart
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ru } from "date-fns/locale";

type PartnerStats = {
  monthlyEarnings: number;
  monthlyOrders: number;
  averageCheck: number;
  conversionRate: number;
  totalFavorites: number;
  averageRating: number;
  totalReviews: number;
};

type PartnerOrder = {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  commissionAmount: string;
  partnerEarnings: string;
  status: string;
  customerName: string | null;
  customerPhone: string | null;
  customerNotes: string | null;
  deliveryAddress: string | null;
  deliveryDate: string | null;
  createdAt: string;
};

type PartnerReview = {
  id: string;
  productId: string | null;
  authorName: string | null;
  isAnonymous: boolean;
  rating: number;
  reviewText: string | null;
  partnerResponse: string | null;
  createdAt: string;
};

type FinanceTransaction = {
  id: string;
  type: string;
  amount: string;
  description: string | null;
  status: string;
  createdAt: string;
};

type PartnerShopProfile = {
  id: string;
  shopName: string;
  description: string | null;
  logoUrl: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  websiteUrl: string | null;
  category: string | null;
  bankName: string | null;
  bankBik: string | null;
  bankAccount: string | null;
  inn: string | null;
  legalName: string | null;
  commissionRate: string;
  isVerified: boolean;
};

export default function PartnerDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("dashboard");
  const [orderFilter, setOrderFilter] = useState<string>("all");

  const { data: stats, isLoading: statsLoading } = useQuery<PartnerStats>({
    queryKey: ["/api/partner/stats"],
    enabled: !!user,
  });

  const { data: orders, isLoading: ordersLoading } = useQuery<PartnerOrder[]>({
    queryKey: ["/api/partner/orders", orderFilter],
    enabled: !!user,
  });

  const { data: reviews, isLoading: reviewsLoading } = useQuery<PartnerReview[]>({
    queryKey: ["/api/partner/reviews"],
    enabled: !!user,
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery<FinanceTransaction[]>({
    queryKey: ["/api/partner/finance"],
    enabled: !!user,
  });

  const { data: balance } = useQuery<{ available: number; pending: number }>({
    queryKey: ["/api/partner/balance"],
    enabled: !!user,
  });

  const { data: shopProfile, isLoading: profileLoading } = useQuery<PartnerShopProfile | null>({
    queryKey: ["/api/partner/profile"],
    enabled: !!user,
  });

  const updateOrderMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      return await apiRequest("PATCH", `/api/partner/orders/${id}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/orders"] });
      toast({ title: "Статус заказа обновлён" });
    },
  });

  const respondToReviewMutation = useMutation({
    mutationFn: async ({ id, response }: { id: string; response: string }) => {
      return await apiRequest("POST", `/api/partner/reviews/${id}/respond`, { response });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/reviews"] });
      toast({ title: "Ответ на отзыв сохранён" });
    },
  });

  const saveProfileMutation = useMutation({
    mutationFn: async (data: Partial<PartnerShopProfile>) => {
      return await apiRequest("POST", "/api/partner/profile", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/partner/profile"] });
      toast({ title: "Профиль сохранён" });
    },
  });

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
      new: { label: "Новый", variant: "default" },
      processing: { label: "В работе", variant: "secondary" },
      shipped: { label: "Отправлен", variant: "outline" },
      completed: { label: "Выполнен", variant: "default" },
      cancelled: { label: "Отменён", variant: "destructive" },
    };
    const info = statusMap[status] || { label: status, variant: "outline" as const };
    return <Badge variant={info.variant}>{info.label}</Badge>;
  };

  const formatCurrency = (value: number | string) => {
    const num = typeof value === "string" ? parseFloat(value) : value;
    return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB" }).format(num);
  };

  const StatCard = ({ icon: Icon, title, value, subtext }: { icon: any; title: string; value: string | number; subtext?: string }) => (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-md bg-muted">
            <Icon className="h-5 w-5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-xl font-semibold">{value}</p>
            {subtext && <p className="text-xs text-muted-foreground">{subtext}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-background p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        <header className="mb-6">
          <h1 className="text-2xl font-bold font-serif text-foreground" data-testid="text-partner-title">
            Партнёрский кабинет
          </h1>
          <p className="text-muted-foreground">
            {shopProfile?.shopName || "Настройте профиль магазина"}
            {shopProfile?.isVerified && (
              <Badge variant="outline" className="ml-2">
                <CheckCircle2 className="h-3 w-3 mr-1" /> Верифицирован
              </Badge>
            )}
          </p>
        </header>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-4 flex-wrap h-auto gap-1">
            <TabsTrigger value="dashboard" className="gap-1" data-testid="tab-dashboard">
              <BarChart3 className="h-4 w-4" /> Dashboard
            </TabsTrigger>
            <TabsTrigger value="orders" className="gap-1" data-testid="tab-orders">
              <ShoppingCart className="h-4 w-4" /> Заказы
            </TabsTrigger>
            <TabsTrigger value="catalog" className="gap-1" data-testid="tab-catalog">
              <Package className="h-4 w-4" /> Каталог
            </TabsTrigger>
            <TabsTrigger value="analytics" className="gap-1" data-testid="tab-analytics">
              <TrendingUp className="h-4 w-4" /> Аналитика
            </TabsTrigger>
            <TabsTrigger value="finance" className="gap-1" data-testid="tab-finance">
              <Wallet className="h-4 w-4" /> Финансы
            </TabsTrigger>
            <TabsTrigger value="reviews" className="gap-1" data-testid="tab-reviews">
              <Star className="h-4 w-4" /> Отзывы
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-1" data-testid="tab-settings">
              <Settings className="h-4 w-4" /> Профиль
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard 
                icon={Wallet} 
                title="Доход за месяц" 
                value={formatCurrency(stats?.monthlyEarnings || 0)} 
              />
              <StatCard 
                icon={ShoppingCart} 
                title="Заказов за месяц" 
                value={stats?.monthlyOrders || 0} 
              />
              <StatCard 
                icon={TrendingUp} 
                title="Средний чек" 
                value={formatCurrency(stats?.averageCheck || 0)} 
              />
              <StatCard 
                icon={Star} 
                title="Средний рейтинг" 
                value={stats?.averageRating?.toFixed(1) || "—"} 
                subtext={`${stats?.totalReviews || 0} отзывов`}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Clock className="h-5 w-5" /> Последние заказы
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {ordersLoading ? (
                    <p className="text-muted-foreground">Загрузка...</p>
                  ) : orders?.length === 0 ? (
                    <p className="text-muted-foreground">Заказов пока нет</p>
                  ) : (
                    <div className="space-y-3">
                      {orders?.slice(0, 5).map((order) => (
                        <div key={order.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                          <div>
                            <p className="font-medium">{order.productName}</p>
                            <p className="text-sm text-muted-foreground">
                              {format(new Date(order.createdAt), "d MMM HH:mm", { locale: ru })}
                            </p>
                          </div>
                          <div className="text-right">
                            {getStatusBadge(order.status)}
                            <p className="text-sm font-medium mt-1">{formatCurrency(order.partnerEarnings)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Star className="h-5 w-5" /> Последние отзывы
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {reviewsLoading ? (
                    <p className="text-muted-foreground">Загрузка...</p>
                  ) : reviews?.length === 0 ? (
                    <p className="text-muted-foreground">Отзывов пока нет</p>
                  ) : (
                    <div className="space-y-3">
                      {reviews?.slice(0, 5).map((review) => (
                        <div key={review.id} className="p-3 bg-muted/50 rounded-md">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="flex">
                              {[...Array(5)].map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`h-4 w-4 ${i < review.rating ? "text-yellow-500 fill-yellow-500" : "text-muted"}`} 
                                />
                              ))}
                            </div>
                            <span className="text-sm text-muted-foreground">
                              {review.isAnonymous ? "Аноним" : review.authorName || "Пользователь"}
                            </span>
                          </div>
                          <p className="text-sm line-clamp-2">{review.reviewText}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="orders">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <CardTitle>Управление заказами</CardTitle>
                  <Select value={orderFilter} onValueChange={setOrderFilter}>
                    <SelectTrigger className="w-[180px]" data-testid="select-order-filter">
                      <SelectValue placeholder="Фильтр" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Все заказы</SelectItem>
                      <SelectItem value="new">Новые</SelectItem>
                      <SelectItem value="processing">В работе</SelectItem>
                      <SelectItem value="completed">Выполненные</SelectItem>
                      <SelectItem value="cancelled">Отменённые</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                {ordersLoading ? (
                  <p className="text-muted-foreground">Загрузка...</p>
                ) : orders?.length === 0 ? (
                  <p className="text-muted-foreground">Нет заказов</p>
                ) : (
                  <div className="space-y-4">
                    {orders?.map((order) => (
                      <div key={order.id} className="p-4 border rounded-md">
                        <div className="flex items-start justify-between gap-4 flex-wrap mb-3">
                          <div>
                            <h4 className="font-semibold">{order.productName}</h4>
                            <p className="text-sm text-muted-foreground">
                              Заказ #{order.id.slice(0, 8)} | {format(new Date(order.createdAt), "d MMMM yyyy, HH:mm", { locale: ru })}
                            </p>
                          </div>
                          {getStatusBadge(order.status)}
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-3">
                          <div>
                            <span className="text-muted-foreground">Количество:</span> {order.quantity}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Сумма:</span> {formatCurrency(order.totalPrice)}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Комиссия:</span> {formatCurrency(order.commissionAmount)}
                          </div>
                          <div>
                            <span className="text-muted-foreground">Ваш доход:</span> <strong>{formatCurrency(order.partnerEarnings)}</strong>
                          </div>
                        </div>
                        {order.customerName && (
                          <p className="text-sm"><span className="text-muted-foreground">Клиент:</span> {order.customerName}</p>
                        )}
                        {order.deliveryAddress && (
                          <p className="text-sm"><span className="text-muted-foreground">Адрес:</span> {order.deliveryAddress}</p>
                        )}
                        {order.customerNotes && (
                          <p className="text-sm mt-2 p-2 bg-muted rounded-md">{order.customerNotes}</p>
                        )}
                        <div className="flex gap-2 mt-3 flex-wrap">
                          {order.status === "new" && (
                            <>
                              <Button 
                                size="sm" 
                                onClick={() => updateOrderMutation.mutate({ id: order.id, status: "processing" })}
                                data-testid={`button-accept-order-${order.id}`}
                              >
                                Принять в работу
                              </Button>
                              <Button 
                                size="sm" 
                                variant="destructive" 
                                onClick={() => updateOrderMutation.mutate({ id: order.id, status: "cancelled" })}
                                data-testid={`button-cancel-order-${order.id}`}
                              >
                                Отклонить
                              </Button>
                            </>
                          )}
                          {order.status === "processing" && (
                            <>
                              <Button 
                                size="sm" 
                                onClick={() => updateOrderMutation.mutate({ id: order.id, status: "shipped" })}
                              >
                                Отправить
                              </Button>
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => updateOrderMutation.mutate({ id: order.id, status: "completed" })}
                              >
                                Выполнен
                              </Button>
                            </>
                          )}
                          {order.status === "shipped" && (
                            <Button 
                              size="sm" 
                              onClick={() => updateOrderMutation.mutate({ id: order.id, status: "completed" })}
                            >
                              Подтвердить выполнение
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="catalog">
            <Card>
              <CardHeader>
                <CardTitle>Каталог товаров</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-4">
                  Управление каталогом товаров будет доступно после интеграции с вашей системой учёта. 
                  Свяжитесь с администратором для подключения.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Card className="bg-muted/50">
                    <CardContent className="p-4 text-center">
                      <Package className="h-12 w-12 mx-auto mb-2 text-muted-foreground" />
                      <p className="font-medium">Добавить товар</p>
                      <p className="text-sm text-muted-foreground">Скоро</p>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard 
                icon={TrendingUp} 
                title="Конверсия" 
                value={`${(stats?.conversionRate || 0).toFixed(1)}%`} 
              />
              <StatCard 
                icon={Heart} 
                title="В избранном" 
                value={stats?.totalFavorites || 0} 
              />
              <StatCard 
                icon={Users} 
                title="Уникальных клиентов" 
                value={stats?.monthlyOrders || 0} 
                subtext="за этот месяц"
              />
              <StatCard 
                icon={Star} 
                title="Всего отзывов" 
                value={stats?.totalReviews || 0} 
              />
            </div>
            <Card>
              <CardHeader>
                <CardTitle>Детальная аналитика</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground">
                  Графики и расширенная аналитика будут доступны при достаточном количестве данных.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="finance">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Card className="bg-green-500/10 border-green-500/20">
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">Доступно к выводу</p>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(balance?.available || 0)}</p>
                </CardContent>
              </Card>
              <Card className="bg-yellow-500/10 border-yellow-500/20">
                <CardContent className="p-4">
                  <p className="text-sm text-muted-foreground">В ожидании</p>
                  <p className="text-2xl font-bold text-yellow-600">{formatCurrency(balance?.pending || 0)}</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <CardTitle>История транзакций</CardTitle>
                  <Button variant="outline" disabled>Запросить выплату</Button>
                </div>
              </CardHeader>
              <CardContent>
                {transactionsLoading ? (
                  <p className="text-muted-foreground">Загрузка...</p>
                ) : transactions?.length === 0 ? (
                  <p className="text-muted-foreground">Транзакций пока нет</p>
                ) : (
                  <div className="space-y-2">
                    {transactions?.map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-3 border rounded-md">
                        <div>
                          <p className="font-medium">
                            {tx.type === "earning" ? "Начисление" : tx.type === "payout" ? "Выплата" : tx.type}
                          </p>
                          <p className="text-sm text-muted-foreground">{tx.description}</p>
                          <p className="text-xs text-muted-foreground">
                            {format(new Date(tx.createdAt), "d MMMM yyyy, HH:mm", { locale: ru })}
                          </p>
                        </div>
                        <div className={`text-lg font-semibold ${tx.type === "earning" ? "text-green-600" : "text-red-600"}`}>
                          {tx.type === "earning" ? "+" : "-"}{formatCurrency(tx.amount)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reviews">
            <Card>
              <CardHeader>
                <CardTitle>Отзывы о вашей продукции</CardTitle>
              </CardHeader>
              <CardContent>
                {reviewsLoading ? (
                  <p className="text-muted-foreground">Загрузка...</p>
                ) : reviews?.length === 0 ? (
                  <p className="text-muted-foreground">Отзывов пока нет</p>
                ) : (
                  <div className="space-y-4">
                    {reviews?.map((review) => (
                      <ReviewCard 
                        key={review.id} 
                        review={review} 
                        onRespond={(response) => respondToReviewMutation.mutate({ id: review.id, response })}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <ProfileSettings profile={shopProfile ?? null} onSave={(data) => saveProfileMutation.mutate(data)} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function ReviewCard({ review, onRespond }: { review: PartnerReview; onRespond: (response: string) => void }) {
  const [showResponse, setShowResponse] = useState(false);
  const [responseText, setResponseText] = useState(review.partnerResponse || "");

  return (
    <div className="p-4 border rounded-md">
      <div className="flex items-center gap-2 mb-2">
        <div className="flex">
          {[...Array(5)].map((_, i) => (
            <Star 
              key={i} 
              className={`h-4 w-4 ${i < review.rating ? "text-yellow-500 fill-yellow-500" : "text-muted"}`} 
            />
          ))}
        </div>
        <span className="text-sm font-medium">
          {review.isAnonymous ? "Аноним" : review.authorName || "Пользователь"}
        </span>
        <span className="text-xs text-muted-foreground">
          {format(new Date(review.createdAt), "d MMMM yyyy", { locale: ru })}
        </span>
      </div>
      <p className="text-sm mb-3">{review.reviewText}</p>
      
      {review.partnerResponse ? (
        <div className="p-3 bg-muted rounded-md">
          <p className="text-xs text-muted-foreground mb-1">Ваш ответ:</p>
          <p className="text-sm">{review.partnerResponse}</p>
        </div>
      ) : (
        <>
          {showResponse ? (
            <div className="space-y-2">
              <Textarea 
                value={responseText} 
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Напишите ответ на отзыв..."
                data-testid={`textarea-review-response-${review.id}`}
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => onRespond(responseText)} data-testid={`button-send-response-${review.id}`}>
                  Отправить
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowResponse(false)}>
                  Отмена
                </Button>
              </div>
            </div>
          ) : (
            <Button size="sm" variant="outline" onClick={() => setShowResponse(true)} data-testid={`button-respond-${review.id}`}>
              Ответить
            </Button>
          )}
        </>
      )}
    </div>
  );
}

function ProfileSettings({ profile, onSave }: { profile: PartnerShopProfile | null; onSave: (data: Partial<PartnerShopProfile>) => void }) {
  const [formData, setFormData] = useState({
    shopName: profile?.shopName || "",
    description: profile?.description || "",
    contactEmail: profile?.contactEmail || "",
    contactPhone: profile?.contactPhone || "",
    websiteUrl: profile?.websiteUrl || "",
    category: profile?.category || "",
    bankName: profile?.bankName || "",
    bankBik: profile?.bankBik || "",
    bankAccount: profile?.bankAccount || "",
    inn: profile?.inn || "",
    legalName: profile?.legalName || "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Основная информация</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="shopName">Название магазина *</Label>
              <Input 
                id="shopName" 
                value={formData.shopName} 
                onChange={(e) => setFormData({...formData, shopName: e.target.value})}
                required
                data-testid="input-shop-name"
              />
            </div>
            <div>
              <Label htmlFor="description">Описание</Label>
              <Textarea 
                id="description" 
                value={formData.description} 
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                data-testid="textarea-shop-description"
              />
            </div>
            <div>
              <Label htmlFor="category">Категория</Label>
              <Select value={formData.category} onValueChange={(v) => setFormData({...formData, category: v})}>
                <SelectTrigger data-testid="select-shop-category">
                  <SelectValue placeholder="Выберите категорию" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="flowers">Цветы</SelectItem>
                  <SelectItem value="restaurants">Рестораны</SelectItem>
                  <SelectItem value="clothing">Одежда</SelectItem>
                  <SelectItem value="jewelry">Украшения</SelectItem>
                  <SelectItem value="transport">Транспорт</SelectItem>
                  <SelectItem value="entertainment">Развлечения</SelectItem>
                  <SelectItem value="other">Другое</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="contactEmail">Контактный email</Label>
              <Input 
                id="contactEmail" 
                type="email"
                value={formData.contactEmail} 
                onChange={(e) => setFormData({...formData, contactEmail: e.target.value})}
                data-testid="input-contact-email"
              />
            </div>
            <div>
              <Label htmlFor="contactPhone">Контактный телефон</Label>
              <Input 
                id="contactPhone" 
                value={formData.contactPhone} 
                onChange={(e) => setFormData({...formData, contactPhone: e.target.value})}
                data-testid="input-contact-phone"
              />
            </div>
            <div>
              <Label htmlFor="websiteUrl">Веб-сайт</Label>
              <Input 
                id="websiteUrl" 
                value={formData.websiteUrl} 
                onChange={(e) => setFormData({...formData, websiteUrl: e.target.value})}
                data-testid="input-website-url"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Реквизиты для выплат</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="legalName">Юридическое название</Label>
              <Input 
                id="legalName" 
                value={formData.legalName} 
                onChange={(e) => setFormData({...formData, legalName: e.target.value})}
                data-testid="input-legal-name"
              />
            </div>
            <div>
              <Label htmlFor="inn">ИНН</Label>
              <Input 
                id="inn" 
                value={formData.inn} 
                onChange={(e) => setFormData({...formData, inn: e.target.value})}
                data-testid="input-inn"
              />
            </div>
            <div>
              <Label htmlFor="bankName">Название банка</Label>
              <Input 
                id="bankName" 
                value={formData.bankName} 
                onChange={(e) => setFormData({...formData, bankName: e.target.value})}
                data-testid="input-bank-name"
              />
            </div>
            <div>
              <Label htmlFor="bankBik">БИК</Label>
              <Input 
                id="bankBik" 
                value={formData.bankBik} 
                onChange={(e) => setFormData({...formData, bankBik: e.target.value})}
                data-testid="input-bank-bik"
              />
            </div>
            <div>
              <Label htmlFor="bankAccount">Расчётный счёт</Label>
              <Input 
                id="bankAccount" 
                value={formData.bankAccount} 
                onChange={(e) => setFormData({...formData, bankAccount: e.target.value})}
                data-testid="input-bank-account"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Комиссия платформы: {profile?.commissionRate || "15.00"}%
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Button type="submit" data-testid="button-save-profile">Сохранить профиль</Button>
      </div>
    </form>
  );
}
