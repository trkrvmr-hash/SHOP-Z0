import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { 
  LayoutDashboard, Users, ShoppingCart, FileText, Image, BookOpen, 
  MessageSquare, Settings, ChevronLeft, Search, Filter, Eye, 
  Edit, Trash2, Plus, Check, X, AlertTriangle, RefreshCw,
  Heart, LogOut, Shield, Clock, Star, Tag, Send
} from "lucide-react";
import type { 
  UserProfile, DateSession, SiteContent, Banner, Scenario, 
  PublishedStory, SupportTicket, AdminOrderComment 
} from "@shared/schema";

type AdminSection = "overview" | "users" | "orders" | "content" | "banners" | "scenarios" | "stories" | "support";

const ADMIN_SECTIONS: { id: AdminSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Обзор", icon: LayoutDashboard },
  { id: "users", label: "Пользователи", icon: Users },
  { id: "orders", label: "Заказы", icon: ShoppingCart },
  { id: "content", label: "Контент", icon: FileText },
  { id: "banners", label: "Баннеры", icon: Image },
  { id: "scenarios", label: "Сценарии", icon: BookOpen },
  { id: "stories", label: "Истории", icon: Star },
  { id: "support", label: "Поддержка", icon: MessageSquare },
];

export default function AdminPanel() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeSection, setActiveSection] = useState<AdminSection>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [userFilter, setUserFilter] = useState<"all" | "patron" | "recipient">("all");
  const [orderFilter, setOrderFilter] = useState<string>("all");
  const [viewAsUserId, setViewAsUserId] = useState<string | null>(null);

  const { data: userProfile, isLoading: profileLoading } = useQuery<UserProfile>({
    queryKey: ["/api/user-profile"],
    enabled: isAuthenticated,
  });

  const { data: allUsers = [] } = useQuery<UserProfile[]>({
    queryKey: ["/api/admin/all-users"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: allOrders = [] } = useQuery<DateSession[]>({
    queryKey: ["/api/admin/all-orders"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: siteContents = [] } = useQuery<SiteContent[]>({
    queryKey: ["/api/admin/site-content"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: allBanners = [] } = useQuery<Banner[]>({
    queryKey: ["/api/admin/banners"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: allScenarios = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/admin/scenarios"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: allStories = [] } = useQuery<PublishedStory[]>({
    queryKey: ["/api/admin/stories"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: supportTickets = [] } = useQuery<SupportTicket[]>({
    queryKey: ["/api/admin/support-tickets"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const filteredUsers = useMemo(() => {
    let users = allUsers;
    if (userFilter !== "all") {
      users = users.filter(u => u.gender === (userFilter === "patron" ? "male" : "female"));
    }
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      users = users.filter(u => 
        u.firstName?.toLowerCase().includes(query) ||
        u.lastName?.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.phone?.includes(query)
      );
    }
    return users;
  }, [allUsers, userFilter, searchQuery]);

  const filteredOrders = useMemo(() => {
    let orders = allOrders;
    if (orderFilter !== "all") {
      orders = orders.filter(o => o.status === orderFilter);
    }
    return orders;
  }, [allOrders, orderFilter]);

  const updateOrderStatusMutation = useMutation({
    mutationFn: async ({ orderId, status }: { orderId: string; status: string }) => {
      const res = await apiRequest("PATCH", `/api/admin/orders/${orderId}/status`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/all-orders"] });
      toast({ title: "Статус обновлён" });
    },
  });

  const toggleAdminMutation = useMutation({
    mutationFn: async ({ targetUserId, makeAdmin }: { targetUserId: string; makeAdmin: boolean }) => {
      const res = await apiRequest("POST", "/api/admin/privileges", { targetUserId, makeAdmin });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/all-users"] });
      toast({ title: "Права администратора обновлены" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-[#0F1A2B] flex items-center justify-center">
        <RefreshCw className="w-8 h-8 text-[#B03060] animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated || !userProfile?.isAdmin) {
    return (
      <div className="min-h-screen bg-[#0F1A2B] flex items-center justify-center">
        <Card className="w-full max-w-md bg-[#1A2A3B] border-[#B03060]/30">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center gap-4 text-center">
              <Shield className="w-16 h-16 text-[#B03060]" />
              <h2 className="text-2xl font-cormorant text-white">Доступ запрещён</h2>
              <p className="text-white/60">У вас нет прав администратора</p>
              <Button 
                onClick={() => setLocation("/")}
                className="bg-[#B03060] hover:bg-[#8B2050]"
              >
                Вернуться на главную
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      draft: "bg-gray-500/20 text-gray-400 border-gray-500/30",
      pending_payment: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
      paid: "bg-green-500/20 text-green-400 border-green-500/30",
      preparing: "bg-blue-500/20 text-blue-400 border-blue-500/30",
      delivered: "bg-purple-500/20 text-purple-400 border-purple-500/30",
      completed: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
      cancelled: "bg-red-500/20 text-red-400 border-red-500/30",
    };
    const labels: Record<string, string> = {
      draft: "Черновик",
      pending_payment: "Ожидает оплаты",
      paid: "Оплачен",
      preparing: "Готовится",
      delivered: "Доставляется",
      completed: "Завершён",
      cancelled: "Отменён",
    };
    return (
      <Badge variant="outline" className={styles[status] || "bg-gray-500/20"}>
        {labels[status] || status}
      </Badge>
    );
  };

  const stats = {
    totalUsers: allUsers.length,
    activeOrders: allOrders.filter(o => ["paid", "preparing", "delivered"].includes(o.status)).length,
    pendingTickets: supportTickets.filter(t => t.status === "open").length,
    revenue: allOrders.filter(o => o.paidAt).reduce((sum, o) => sum + parseFloat(o.total || "0"), 0),
  };

  return (
    <div className="min-h-screen bg-[#0F1A2B] flex">
      <aside className="w-64 bg-[#1A2A3B] border-r border-[#B03060]/20 flex flex-col">
        <div className="p-4 border-b border-[#B03060]/20">
          <button 
            onClick={() => setLocation("/")} 
            className="flex items-center gap-2 hover-elevate active-elevate-2 rounded-xl p-2 w-full"
            data-testid="link-admin-home"
          >
            <Heart className="w-5 h-5 text-[#B03060] fill-[#B03060]/20" />
            <span className="font-cormorant text-xl tracking-[0.15em] text-white uppercase">Aethel</span>
          </button>
          <div className="mt-2 flex items-center gap-2">
            <Badge variant="outline" className="text-[10px] border-[#FFD700] text-[#FFD700]">
              <Shield className="w-3 h-3 mr-1" />
              Администратор
            </Badge>
          </div>
        </div>

        <nav className="flex-1 p-3">
          <div className="space-y-1">
            {ADMIN_SECTIONS.map((section) => (
              <Button
                key={section.id}
                variant={activeSection === section.id ? "default" : "ghost"}
                className={`w-full justify-start gap-3 ${
                  activeSection === section.id 
                    ? "bg-[#B03060] text-white" 
                    : "text-white/70 hover:text-white hover:bg-white/5"
                }`}
                onClick={() => setActiveSection(section.id)}
                data-testid={`admin-nav-${section.id}`}
              >
                <section.icon className="w-4 h-4" />
                {section.label}
                {section.id === "support" && stats.pendingTickets > 0 && (
                  <Badge className="ml-auto bg-red-500 text-white text-xs">
                    {stats.pendingTickets}
                  </Badge>
                )}
              </Button>
            ))}
          </div>
        </nav>

        <div className="p-4 border-t border-[#B03060]/20">
          <div className="flex items-center gap-3 mb-3">
            <Avatar className="h-8 w-8">
              <AvatarImage src={userProfile?.avatarUrl || ""} />
              <AvatarFallback className="bg-[#B03060]/30 text-white text-sm">
                {userProfile?.firstName?.[0] || "A"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate">{userProfile?.firstName}</p>
              <p className="text-xs text-white/50 truncate">{userProfile?.email}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-white/60 hover:text-white"
            onClick={() => setLocation("/api/logout")}
            data-testid="admin-logout"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Выйти
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-6">
          {activeSection === "overview" && (
            <div className="space-y-6">
              <h1 className="text-3xl font-cormorant text-white">Панель управления</h1>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-[#1A2A3B] border-[#B03060]/20">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-white/60">Пользователи</p>
                        <p className="text-3xl font-bold text-white">{stats.totalUsers}</p>
                      </div>
                      <Users className="w-10 h-10 text-[#B03060]/50" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-[#1A2A3B] border-[#B03060]/20">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-white/60">Активные заказы</p>
                        <p className="text-3xl font-bold text-white">{stats.activeOrders}</p>
                      </div>
                      <ShoppingCart className="w-10 h-10 text-[#B03060]/50" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-[#1A2A3B] border-[#B03060]/20">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-white/60">Тикеты поддержки</p>
                        <p className="text-3xl font-bold text-white">{stats.pendingTickets}</p>
                      </div>
                      <MessageSquare className="w-10 h-10 text-[#B03060]/50" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-[#1A2A3B] border-[#B03060]/20">
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-white/60">Выручка</p>
                        <p className="text-3xl font-bold text-white">{stats.revenue.toLocaleString()} ₽</p>
                      </div>
                      <Star className="w-10 h-10 text-[#FFD700]/50" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-[#1A2A3B] border-[#B03060]/20">
                  <CardHeader>
                    <CardTitle className="text-white">Последние заказы</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {allOrders.slice(0, 5).map((order) => (
                        <div key={order.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                          <div>
                            <p className="text-white text-sm">Заказ #{order.id.slice(-6)}</p>
                            <p className="text-white/50 text-xs">
                              {order.createdAt && new Date(order.createdAt).toLocaleDateString("ru-RU")}
                            </p>
                          </div>
                          {getStatusBadge(order.status)}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-[#1A2A3B] border-[#B03060]/20">
                  <CardHeader>
                    <CardTitle className="text-white">Новые пользователи</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {allUsers.slice(0, 5).map((u) => (
                        <div key={u.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={u.avatarUrl || ""} />
                            <AvatarFallback className="bg-[#B03060]/30 text-white text-xs">
                              {u.firstName?.[0] || "?"}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <p className="text-white text-sm">{u.firstName} {u.lastName}</p>
                            <p className="text-white/50 text-xs">{u.email}</p>
                          </div>
                          <Badge variant="outline" className={u.gender === "male" ? "border-blue-400 text-blue-400" : "border-pink-400 text-pink-400"}>
                            {u.gender === "male" ? "М" : "Ж"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}

          {activeSection === "users" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h1 className="text-3xl font-cormorant text-white">Пользователи</h1>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <Input
                      placeholder="Поиск..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 bg-[#1A2A3B] border-[#B03060]/30 text-white w-64"
                      data-testid="admin-user-search"
                    />
                  </div>
                  <Select value={userFilter} onValueChange={(v) => setUserFilter(v as typeof userFilter)}>
                    <SelectTrigger className="w-40 bg-[#1A2A3B] border-[#B03060]/30 text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Все</SelectItem>
                      <SelectItem value="patron">Мужчины</SelectItem>
                      <SelectItem value="recipient">Женщины</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Card className="bg-[#1A2A3B] border-[#B03060]/20">
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="text-left p-4 text-white/60 text-sm font-medium">Пользователь</th>
                          <th className="text-left p-4 text-white/60 text-sm font-medium">Email</th>
                          <th className="text-left p-4 text-white/60 text-sm font-medium">Телефон</th>
                          <th className="text-left p-4 text-white/60 text-sm font-medium">Пол</th>
                          <th className="text-left p-4 text-white/60 text-sm font-medium">Регистрация</th>
                          <th className="text-left p-4 text-white/60 text-sm font-medium">Действия</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredUsers.map((u) => (
                          <tr key={u.id} className="border-b border-white/5 hover:bg-white/5">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={u.avatarUrl || ""} />
                                  <AvatarFallback className="bg-[#B03060]/30 text-white text-xs">
                                    {u.firstName?.[0] || "?"}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-white text-sm">{u.firstName} {u.lastName}</p>
                                  {u.isAdmin && (
                                    <Badge variant="outline" className="text-[10px] border-[#FFD700] text-[#FFD700]">
                                      Админ
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="p-4 text-white/70 text-sm">{u.email || "-"}</td>
                            <td className="p-4 text-white/70 text-sm">{u.phone || "-"}</td>
                            <td className="p-4">
                              <Badge variant="outline" className={u.gender === "male" ? "border-blue-400 text-blue-400" : "border-pink-400 text-pink-400"}>
                                {u.gender === "male" ? "М" : "Ж"}
                              </Badge>
                            </td>
                            <td className="p-4 text-white/50 text-sm">
                              {u.createdAt && new Date(u.createdAt).toLocaleDateString("ru-RU")}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2">
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="text-white/60 hover:text-white"
                                  onClick={() => setViewAsUserId(u.userId)}
                                  data-testid={`view-as-${u.id}`}
                                >
                                  <Eye className="w-4 h-4" />
                                </Button>
                                {u.userId !== userProfile?.userId && (
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className={u.isAdmin ? "text-[#FFD700]" : "text-white/60 hover:text-[#FFD700]"}
                                    onClick={() => toggleAdminMutation.mutate({ 
                                      targetUserId: u.userId, 
                                      makeAdmin: !u.isAdmin 
                                    })}
                                    data-testid={`toggle-admin-${u.id}`}
                                  >
                                    <Shield className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeSection === "orders" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h1 className="text-3xl font-cormorant text-white">Заказы</h1>
                <Select value={orderFilter} onValueChange={setOrderFilter}>
                  <SelectTrigger className="w-48 bg-[#1A2A3B] border-[#B03060]/30 text-white">
                    <SelectValue placeholder="Фильтр по статусу" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Все статусы</SelectItem>
                    <SelectItem value="draft">Черновик</SelectItem>
                    <SelectItem value="pending_payment">Ожидает оплаты</SelectItem>
                    <SelectItem value="paid">Оплачен</SelectItem>
                    <SelectItem value="preparing">Готовится</SelectItem>
                    <SelectItem value="delivered">Доставляется</SelectItem>
                    <SelectItem value="completed">Завершён</SelectItem>
                    <SelectItem value="cancelled">Отменён</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <Card key={order.id} className="bg-[#1A2A3B] border-[#B03060]/20">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4 flex-wrap">
                        <div className="space-y-2">
                          <div className="flex items-center gap-3">
                            <h3 className="text-white font-medium">Заказ #{order.id.slice(-8)}</h3>
                            {getStatusBadge(order.status)}
                          </div>
                          <div className="text-sm text-white/60 space-y-1">
                            <p>Создан: {order.createdAt && new Date(order.createdAt).toLocaleString("ru-RU")}</p>
                            {order.scheduledDate && (
                              <p>Запланирован: {new Date(order.scheduledDate).toLocaleDateString("ru-RU")}</p>
                            )}
                            <p>Сумма: <span className="text-white">{order.total} ₽</span></p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Select
                            value={order.status}
                            onValueChange={(status) => updateOrderStatusMutation.mutate({ orderId: order.id, status })}
                          >
                            <SelectTrigger className="w-44 bg-white/5 border-white/10 text-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="draft">Черновик</SelectItem>
                              <SelectItem value="pending_payment">Ожидает оплаты</SelectItem>
                              <SelectItem value="paid">Оплачен</SelectItem>
                              <SelectItem value="preparing">Готовится</SelectItem>
                              <SelectItem value="delivered">Доставляется</SelectItem>
                              <SelectItem value="completed">Завершён</SelectItem>
                              <SelectItem value="cancelled">Отменён</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {filteredOrders.length === 0 && (
                  <div className="text-center py-12">
                    <ShoppingCart className="w-12 h-12 text-white/20 mx-auto mb-4" />
                    <p className="text-white/60">Нет заказов</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "content" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h1 className="text-3xl font-cormorant text-white">Управление контентом</h1>
                <Button className="bg-[#B03060] hover:bg-[#8B2050]">
                  <Plus className="w-4 h-4 mr-2" />
                  Добавить текст
                </Button>
              </div>

              <div className="grid gap-4">
                {siteContents.map((content) => (
                  <Card key={content.id} className="bg-[#1A2A3B] border-[#B03060]/20">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs border-white/30 text-white/70">
                              {content.section}
                            </Badge>
                            <span className="text-white/50 text-sm">{content.key}</span>
                          </div>
                          <h3 className="text-white font-medium mb-1">{content.title}</h3>
                          <p className="text-white/60 text-sm line-clamp-2">{content.content}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="icon" variant="ghost" className="text-white/60 hover:text-white">
                            <Edit className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {siteContents.length === 0 && (
                  <div className="text-center py-12">
                    <FileText className="w-12 h-12 text-white/20 mx-auto mb-4" />
                    <p className="text-white/60">Нет контента для редактирования</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "banners" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h1 className="text-3xl font-cormorant text-white">Баннеры</h1>
                <Button className="bg-[#B03060] hover:bg-[#8B2050]">
                  <Plus className="w-4 h-4 mr-2" />
                  Добавить баннер
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {allBanners.map((banner) => (
                  <Card key={banner.id} className="bg-[#1A2A3B] border-[#B03060]/20 overflow-hidden">
                    {banner.imageUrl && (
                      <div className="h-32 bg-cover bg-center" style={{ backgroundImage: `url(${banner.imageUrl})` }} />
                    )}
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <h3 className="text-white font-medium">{banner.title}</h3>
                          <p className="text-white/60 text-sm">{banner.subtitle}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-xs border-white/30 text-white/70">
                              {banner.position}
                            </Badge>
                            <Badge variant={banner.isActive ? "default" : "secondary"} className={banner.isActive ? "bg-green-500/20 text-green-400" : ""}>
                              {banner.isActive ? "Активен" : "Неактивен"}
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="icon" variant="ghost" className="text-white/60 hover:text-white">
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button size="icon" variant="ghost" className="text-white/60 hover:text-red-400">
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {allBanners.length === 0 && (
                  <div className="col-span-2 text-center py-12">
                    <Image className="w-12 h-12 text-white/20 mx-auto mb-4" />
                    <p className="text-white/60">Нет баннеров</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "scenarios" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h1 className="text-3xl font-cormorant text-white">Сценарии</h1>
                <Button className="bg-[#B03060] hover:bg-[#8B2050]">
                  <Plus className="w-4 h-4 mr-2" />
                  Добавить сценарий
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allScenarios.map((scenario) => (
                  <Card key={scenario.id} className="bg-[#1A2A3B] border-[#B03060]/20 overflow-hidden">
                    {scenario.imageUrl && (
                      <div className="h-40 bg-cover bg-center" style={{ backgroundImage: `url(${scenario.imageUrl})` }} />
                    )}
                    <CardContent className="p-4">
                      <h3 className="text-white font-medium mb-1">{scenario.name}</h3>
                      <p className="text-white/60 text-sm line-clamp-2 mb-2">{scenario.shortDescription}</p>
                      <div className="flex flex-wrap items-center gap-1 mb-2">
                        {scenario.tags?.slice(0, 3).map((tag) => (
                          <Badge key={tag} variant="outline" className="text-xs border-[#B03060]/50 text-[#B03060]">
                            #{tag}
                          </Badge>
                        ))}
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-white/70 text-sm">
                          {scenario.minPrice && scenario.maxPrice 
                            ? `${scenario.minPrice} - ${scenario.maxPrice} ₽`
                            : scenario.minPrice ? `от ${scenario.minPrice} ₽` : "Цена не указана"
                          }
                        </span>
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="ghost" className="text-white/60 hover:text-white">
                            <Edit className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {allScenarios.length === 0 && (
                  <div className="col-span-3 text-center py-12">
                    <BookOpen className="w-12 h-12 text-white/20 mx-auto mb-4" />
                    <p className="text-white/60">Нет сценариев</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "stories" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <h1 className="text-3xl font-cormorant text-white">Истории (Social Proof)</h1>
                <Button className="bg-[#B03060] hover:bg-[#8B2050]">
                  <Plus className="w-4 h-4 mr-2" />
                  Добавить историю
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {allStories.map((story) => (
                  <Card key={story.id} className="bg-[#1A2A3B] border-[#B03060]/20">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-4">
                        {story.imageUrl && (
                          <div className="w-20 h-20 rounded-lg bg-cover bg-center flex-shrink-0" style={{ backgroundImage: `url(${story.imageUrl})` }} />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-white font-medium">{story.title}</h3>
                            <Badge variant={story.isActive ? "default" : "secondary"} className={story.isActive ? "bg-green-500/20 text-green-400" : "bg-yellow-500/20 text-yellow-400"}>
                              {story.isActive ? "Опубликовано" : "На модерации"}
                            </Badge>
                          </div>
                          <p className="text-white/60 text-sm italic mb-2">"{story.quote}"</p>
                          <p className="text-white/50 text-sm">— {story.authorName}, {story.city}</p>
                          {story.rating && (
                            <div className="flex items-center gap-1 mt-2">
                              {Array.from({ length: story.rating }).map((_, i) => (
                                <Star key={i} className="w-3 h-3 text-[#FFD700] fill-[#FFD700]" />
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t border-white/10">
                        {!story.isActive && (
                          <Button size="sm" className="bg-green-600 hover:bg-green-700">
                            <Check className="w-4 h-4 mr-1" />
                            Опубликовать
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" className="text-white/60 hover:text-white">
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="text-white/60 hover:text-red-400">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {allStories.length === 0 && (
                  <div className="col-span-2 text-center py-12">
                    <Star className="w-12 h-12 text-white/20 mx-auto mb-4" />
                    <p className="text-white/60">Нет историй</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeSection === "support" && (
            <div className="space-y-6">
              <h1 className="text-3xl font-cormorant text-white">Поддержка</h1>

              <div className="space-y-4">
                {supportTickets.map((ticket) => (
                  <Card key={ticket.id} className="bg-[#1A2A3B] border-[#B03060]/20">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="text-white font-medium">{ticket.subject}</h3>
                            <Badge variant="outline" className={
                              ticket.status === "open" ? "border-yellow-400 text-yellow-400" :
                              ticket.status === "in_progress" ? "border-blue-400 text-blue-400" :
                              ticket.status === "resolved" ? "border-green-400 text-green-400" :
                              "border-gray-400 text-gray-400"
                            }>
                              {ticket.status === "open" ? "Открыт" :
                               ticket.status === "in_progress" ? "В работе" :
                               ticket.status === "resolved" ? "Решён" : "Закрыт"}
                            </Badge>
                            <Badge variant="outline" className={
                              ticket.priority === "urgent" ? "border-red-400 text-red-400" :
                              ticket.priority === "high" ? "border-orange-400 text-orange-400" :
                              "border-gray-400 text-gray-400"
                            }>
                              {ticket.priority === "urgent" ? "Срочно" :
                               ticket.priority === "high" ? "Важно" :
                               ticket.priority === "normal" ? "Обычный" : "Низкий"}
                            </Badge>
                          </div>
                          <p className="text-white/50 text-sm">
                            Создан: {ticket.createdAt && new Date(ticket.createdAt).toLocaleString("ru-RU")}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" variant="ghost" className="text-white/60 hover:text-white">
                            <MessageSquare className="w-4 h-4 mr-1" />
                            Ответить
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {supportTickets.length === 0 && (
                  <div className="text-center py-12">
                    <MessageSquare className="w-12 h-12 text-white/20 mx-auto mb-4" />
                    <p className="text-white/60">Нет тикетов поддержки</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Dialog open={!!viewAsUserId} onOpenChange={() => setViewAsUserId(null)}>
        <DialogContent className="max-w-4xl max-h-[80vh] bg-[#1A2A3B] border-[#B03060]/30">
          <DialogHeader>
            <DialogTitle className="text-white">Просмотр профиля пользователя</DialogTitle>
            <DialogDescription className="text-white/60">
              Режим только для чтения
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <p className="text-white/60 text-center">
              Функция View As будет доступна в следующей версии
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
