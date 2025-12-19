import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { 
  Heart, Gift, Plus, ArrowRight, LogOut, Calendar, Check, Sparkles, 
  Home, History, User, BookOpen, Star, Ruler, MapPin, Settings,
  CreditCard, Bell, Car, Trash2, RefreshCw, Lock, Eye, EyeOff, Clock, MessageSquare, ShieldAlert, Camera, Menu, Search, Handshake
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { PatronProfile, DateSession, WishlistItem, PatronSavedItem, RecipientSharedInsight, UserProfile } from "@shared/schema";
import { NotificationSettings } from "@/components/notification-settings";
import { NotificationBell } from "@/components/notification-bell";
import { CartDrawer } from "@/components/cart-drawer";

type TabType = "dashboard" | "history" | "partner" | "inspiration" | "wishlist" | "sizing" | "address" | "settings" | "reviews" | "partnerDash";

const TABS: { id: TabType; label: string; sublabel: string; icon: typeof Home; partnerOrAdmin?: boolean }[] = [
  { id: "dashboard", label: "Главная", sublabel: "Информационная панель", icon: Home },
  { id: "history", label: "Мои истории", sublabel: "Архив заказов", icon: History },
  { id: "partner", label: "Её профиль", sublabel: "Профиль партнёра", icon: User },
  { id: "inspiration", label: "Библиотека", sublabel: "Вдохновение", icon: BookOpen },
  { id: "wishlist", label: "Вишлист", sublabel: "Ваши желания", icon: Star },
  { id: "sizing", label: "Инфо", sublabel: "Размеры", icon: Ruler },
  { id: "address", label: "Адрес", sublabel: "Контактные данные", icon: MapPin },
  { id: "settings", label: "Настройки", sublabel: "Безопасность", icon: Settings },
  { id: "reviews", label: "Отзывы", sublabel: "Ваши отзывы", icon: MessageSquare },
  { id: "partnerDash", label: "Партнерская", sublabel: "Кабинет партнёра", icon: Handshake, partnerOrAdmin: true },
];

const FLATTERING_TITLES_MALE = [
  "джентльмен",
  "романтик",
  "покоритель сердец",
  "настоящий мужчина",
  "герой",
  "мастер сюрпризов",
  "щедрая душа",
];

export default function PatronDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [partnerCode, setPartnerCode] = useState("");
  const [blacklistCode, setBlacklistCode] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewBody, setReviewBody] = useState("");
  const [reviewingSessionId, setReviewingSessionId] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  
  const [personalFirstName, setPersonalFirstName] = useState("");
  const [personalLastName, setPersonalLastName] = useState("");
  const [personalBirthDate, setPersonalBirthDate] = useState("");
  const [personalGender, setPersonalGender] = useState<"male" | "female" | "">("");
  const [personalPhone, setPersonalPhone] = useState("");
  const [personalEmail, setPersonalEmail] = useState("");
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [notificationConsent, setNotificationConsent] = useState(false);
  
  // Preference form state
  const [allergies, setAllergies] = useState("");
  const [favoriteFlowers, setFavoriteFlowers] = useState("");
  const [clothingColors, setClothingColors] = useState("");
  const [metalPreference, setMetalPreference] = useState("");

  const flatteringTitle = useMemo(() => {
    return FLATTERING_TITLES_MALE[Math.floor(Math.random() * FLATTERING_TITLES_MALE.length)];
  }, []);

  const { data: userProfile } = useQuery<UserProfile>({
    queryKey: ["/api/user-profile"],
    enabled: isAuthenticated,
  });

  const visibleTabs = useMemo(() => {
    return TABS.filter(tab => {
      if (tab.partnerOrAdmin) return userProfile?.isAdmin || userProfile?.isPartner;
      return true;
    });
  }, [userProfile?.isAdmin, userProfile?.isPartner]);

  const handleTabClick = (tabId: TabType) => {
    if (tabId === "partnerDash") {
      setLocation("/partner");
      return;
    }
    setActiveTab(tabId);
  };

  const { data: profile, isLoading: profileLoading } = useQuery<PatronProfile>({
    queryKey: ["/api/patron-profile"],
    enabled: isAuthenticated,
  });
  
  // Derive partner linked state from profile
  const isPartnerLinked = Boolean(profile?.linkedRecipientCode);

  const { data: sessions = [] } = useQuery<DateSession[]>({
    queryKey: ["/api/date-sessions"],
    enabled: isAuthenticated,
  });

  const { data: savedItems = [] } = useQuery<PatronSavedItem[]>({
    queryKey: ["/api/patron/saved-items"],
    enabled: isAuthenticated,
  });

  const { data: wishlist = [] } = useQuery<WishlistItem[]>({
    queryKey: ["/api/wishlist"],
    enabled: isAuthenticated,
  });

  const { data: partnerProfile } = useQuery<{ triggers: string[]; wishlist: WishlistItem[]; feedback: string } | null>({
    queryKey: ["/api/patron/partner-profile"],
    enabled: isAuthenticated && isPartnerLinked,
  });

  const { data: upcomingSession } = useQuery<DateSession | null>({
    queryKey: ["/api/upcoming-session?role=patron"],
    enabled: isAuthenticated,
  });

  const { data: blacklist = [] } = useQuery<{id: string; blockedPartnerCode: string; reason?: string; createdAt: Date}[]>({
    queryKey: ["/api/blacklist"],
    enabled: isAuthenticated,
  });

  const { data: reviews = [] } = useQuery<{id: string; sessionId: string; rating: number; title?: string; body?: string; createdAt: Date}[]>({
    queryKey: ["/api/reviews"],
    enabled: isAuthenticated,
  });

  // Get the active draft session for the cart
  const activeCartSessionId = useMemo(() => {
    const draftSession = sessions.find(s => s.status === "draft");
    return draftSession?.id || null;
  }, [sessions]);

  // Initialize preference form state from profile
  useEffect(() => {
    if (profile) {
      setAllergies(profile.allergies || "");
      setFavoriteFlowers((profile.favoriteFlowers || []).join(", "));
      setClothingColors((profile.clothingColorPreferences || []).join(", "));
      setMetalPreference(profile.metalPreference || "");
    }
  }, [profile]);

  // Initialize personal data from userProfile
  useEffect(() => {
    if (userProfile) {
      setPersonalFirstName(userProfile.firstName || "");
      setPersonalLastName(userProfile.lastName || "");
      setPersonalBirthDate(userProfile.birthDate ? new Date(userProfile.birthDate).toISOString().split('T')[0] : "");
      setPersonalGender((userProfile.gender as "male" | "female") || "");
      setPersonalPhone((userProfile as any).phone || "");
      setPersonalEmail((userProfile as any).email || "");
    }
  }, [userProfile]);

  // Redirect to correct dashboard based on gender
  useEffect(() => {
    if (userProfile?.gender === "female") {
      setLocation("/recipient");
    }
  }, [userProfile?.gender, setLocation]);

  const calculateAge = (birthDate: string) => {
    if (!birthDate) return null;
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const updateUserProfileMutation = useMutation({
    mutationFn: async (data: { firstName?: string; lastName?: string; birthDate?: string; gender?: string; phone?: string; email?: string }) => {
      const res = await apiRequest("PATCH", "/api/user-profile", data);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-profile"] });
      toast({ title: "Сохранено", description: "Личные данные обновлены" });
      
      const hadPhoneBefore = (userProfile as any)?.phone;
      const hadEmailBefore = (userProfile as any)?.email;
      const isAddingPhone = variables.phone && !hadPhoneBefore;
      const isAddingEmail = variables.email && !hadEmailBefore;
      
      if (isAddingPhone || isAddingEmail) {
        setShowNotificationModal(true);
      }
    },
  });

  const createSessionMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/date-sessions", {});
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/date-sessions"] });
      setLocation(`/date-builder/${data.id}`);
    },
    onError: () => {
      toast({ title: "Ошибка", description: "Не удалось создать свидание", variant: "destructive" });
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: Partial<PatronProfile>) => {
      const res = await apiRequest("PATCH", "/api/patron-profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patron-profile"] });
      toast({ title: "Сохранено", description: "Профиль обновлён" });
    },
  });

  const uploadAvatarMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("avatar", file);
      const res = await fetch("/api/upload-avatar", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-profile"] });
      toast({ title: "Успешно", description: "Фото профиля обновлено" });
    },
    onError: () => {
      toast({ title: "Ошибка", description: "Не удалось загрузить фото", variant: "destructive" });
    },
  });

  const handleAvatarClick = () => {
    avatarInputRef.current?.click();
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({ title: "Ошибка", description: "Файл слишком большой (макс. 5MB)", variant: "destructive" });
        return;
      }
      uploadAvatarMutation.mutate(file);
    }
  };

  const linkPartnerMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await apiRequest("POST", "/api/patron/partner-link", { code });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patron-profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/patron/partner-profile"] });
      toast({ title: "Успешно", description: "Партнёр подключен" });
    },
    onError: () => {
      toast({ title: "Ошибка", description: "Неверный код партнёра", variant: "destructive" });
    },
  });

  const addToBlacklistMutation = useMutation({
    mutationFn: async (data: { partnerCode: string; reason?: string }) => {
      const res = await apiRequest("POST", "/api/blacklist", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/blacklist"] });
      setBlacklistCode("");
      toast({ title: "Добавлено", description: "Партнёр добавлен в чёрный список" });
    },
    onError: () => {
      toast({ title: "Ошибка", description: "Не удалось добавить в чёрный список", variant: "destructive" });
    },
  });

  const removeFromBlacklistMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/blacklist/${id}`, {});
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/blacklist"] });
      toast({ title: "Удалено", description: "Партнёр удалён из чёрного списка" });
    },
  });

  const submitReviewMutation = useMutation({
    mutationFn: async (data: { sessionId: string; rating: number; title?: string; body?: string }) => {
      const res = await apiRequest("POST", "/api/reviews", { ...data, reviewerRole: "patron" });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      setReviewingSessionId(null);
      setReviewRating(5);
      setReviewTitle("");
      setReviewBody("");
      toast({ title: "Спасибо", description: "Ваш отзыв сохранён" });
    },
    onError: () => {
      toast({ title: "Ошибка", description: "Не удалось сохранить отзыв", variant: "destructive" });
    },
  });

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    setLocation("/");
    return null;
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      draft: "Замысел",
      pending_payment: "Ожидает оплаты",
      paid: "Оплачено",
      preparing: "Производство",
      delivered: "Доставлено",
      completed: "Завершено",
      cancelled: "Отменено",
    };
    return labels[status] || status;
  };

  const getProgressValue = (status: string) => {
    const values: Record<string, number> = {
      draft: 10,
      pending_payment: 20,
      paid: 40,
      preparing: 60,
      delivered: 85,
      completed: 100,
    };
    return values[status] || 0;
  };

  const latestSession = sessions.find(s => !["completed", "cancelled"].includes(s.status));
  const completedSessions = sessions.filter(s => ["delivered", "completed"].includes(s.status));

  const sidebarStyle = {
    "--sidebar-width": "22rem",
    "--sidebar-width-icon": "4rem",
  };

  const MobileMenu = () => (
    <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden fixed top-4 right-4 z-50 bg-[#FAF8F5]/90 backdrop-blur-sm border border-[#C4A484]/30"
          data-testid="button-mobile-menu"
        >
          <Menu className="h-5 w-5 text-[#722F37]" />
        </Button>
      </SheetTrigger>
      <div className="md:hidden fixed top-4 right-16 z-50">
        <NotificationBell />
      </div>
      <SheetContent side="right" className="w-72 bg-[#FAF8F5] p-6">
        <div className="flex flex-col gap-3 mt-8">
          {visibleTabs.map((tab) => (
            <Button
              key={tab.id}
              variant={activeTab === tab.id ? "default" : "outline"}
              className={`rounded-full px-5 py-3 text-xs uppercase tracking-wider ${
                activeTab === tab.id 
                  ? "bg-[#722F37] text-white border-[#722F37]" 
                  : "bg-transparent border-[#C4A484]/40 text-[#0A1628]/70"
              }`}
              onClick={() => {
                handleTabClick(tab.id);
                setMobileMenuOpen(false);
              }}
              data-testid={`tab-mobile-${tab.id}`}
            >
              {tab.label}
            </Button>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Button 
            variant="outline" 
            size="sm"
            className="rounded-full px-4 text-xs uppercase tracking-wider border-[#C4A484]/40 text-[#0A1628]/60"
            onClick={() => setLocation("/api/logout")}
            data-testid="button-mobile-logout"
          >
            <LogOut className="w-3 h-3 mr-1" />
            Выйти
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );

  return (
    <SidebarProvider style={sidebarStyle as React.CSSProperties} open={true}>
      <div className="flex flex-row-reverse h-screen w-full bg-[#FAF8F5]">
        <MobileMenu />
        {/* Sidebar - Right Side (Hidden on Mobile) */}
        <Sidebar side="right" className="border-none sidebar-no-border hidden md:flex" collapsible="none">
          <SidebarContent className="bg-[#FAF8F5]">
            <SidebarGroup className="px-4 pt-6">
              <SidebarGroupContent>
                <div className="flex flex-col gap-4">
                  {visibleTabs.map((tab) => (
                    <Button
                      key={tab.id}
                      variant={activeTab === tab.id ? "default" : "outline"}
                      className={`rounded-full px-5 py-3 text-xs uppercase tracking-wider ${
                        activeTab === tab.id 
                          ? "bg-[#722F37] text-white border-[#722F37]" 
                          : "bg-transparent border-[#C4A484]/40 text-[#0A1628]/70"
                      }`}
                      onClick={() => handleTabClick(tab.id)}
                      data-testid={`tab-${tab.id}`}
                    >
                      {tab.label}
                    </Button>
                  ))}
                </div>
              </SidebarGroupContent>
            </SidebarGroup>
            <div className="mt-auto p-6 pt-4 flex flex-col items-center gap-3">
              <NotificationBell />
              <Button 
                variant="outline" 
                size="sm"
                className="rounded-full px-4 text-xs uppercase tracking-wider border-[#C4A484]/40 text-[#0A1628]/60"
                onClick={() => setLocation("/api/logout")}
                data-testid="button-logout"
              >
                <LogOut className="w-3 h-3 mr-1" />
                Выйти
              </Button>
            </div>
          </SidebarContent>
        </Sidebar>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          <div className="p-6 max-w-4xl mx-auto">
            <div className="flex flex-col items-center mb-8">
              <div className="w-full flex items-center justify-between mb-4">
                <div className="w-24" />
                <button 
                  onClick={() => setLocation("/")} 
                  className="flex items-center justify-center gap-2 hover-elevate active-elevate-2 rounded-xl p-3"
                  data-testid="button-logo"
                >
                  <Heart className="w-5 h-5 text-[#8B6B7B] fill-[#8B6B7B]/20" />
                  <span className="font-cormorant text-2xl tracking-[0.2em] text-[#5A5A5A] uppercase">Aethel</span>
                </button>
                <div className="w-24 flex justify-end">
                  {activeCartSessionId && (
                    <CartDrawer sessionId={activeCartSessionId} />
                  )}
                </div>
              </div>
              <h2 className="font-cormorant text-2xl font-light text-[#0A1628]/70">
                {TABS.find(t => t.id === activeTab)?.label}
              </h2>
            </div>

            {/* Dashboard Tab */}
            {activeTab === "dashboard" && (
              <div className="max-w-4xl mx-auto space-y-8">
                {/* Welcome Card with Avatar */}
                <Card className="bg-gradient-to-br from-[#FAF8F5] to-[#E8D5D0]/30 border-[#C4A484]/20">
                  <CardContent className="pt-8 pb-8">
                    <div className="flex flex-col items-center text-center space-y-4">
                      <input
                        type="file"
                        ref={avatarInputRef}
                        onChange={handleAvatarChange}
                        accept="image/*"
                        className="hidden"
                        data-testid="input-avatar-upload"
                      />
                      <button
                        onClick={handleAvatarClick}
                        className="relative group cursor-pointer"
                        data-testid="button-avatar-edit"
                      >
                        <Avatar className="h-24 w-24 border-4 border-[#C4A484]/30 shadow-lg">
                          <AvatarImage src={user?.profileImageUrl || ""} alt={user?.firstName || "Аватар"} />
                          <AvatarFallback className="bg-[#E8D5D0] text-[#0A1628] text-3xl font-cormorant font-semibold">
                            {(user?.firstName?.[0] || "A").toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                          <Camera className="w-6 h-6 text-white" />
                        </div>
                        {uploadAvatarMutation.isPending && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                            <RefreshCw className="w-6 h-6 text-white animate-spin" />
                          </div>
                        )}
                      </button>
                      <div>
                        <p className="text-[#C4A484] text-sm uppercase tracking-widest mb-1">{flatteringTitle}</p>
                        <h2 className="font-cormorant text-3xl font-semibold text-[#0A1628]">
                          Добро пожаловать{user?.firstName ? `, ${user.firstName}` : ""}
                        </h2>
                        <p className="text-[#0A1628]/60 mt-1">Ваш личный кабинет готов к использованию</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Personal Data */}
                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Личные данные
                    </CardTitle>
                    <CardDescription>Основная информация о вас</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Имя</Label>
                        <Input 
                          placeholder="Введите имя"
                          value={personalFirstName}
                          onChange={(e) => setPersonalFirstName(e.target.value)}
                          data-testid="input-first-name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Фамилия</Label>
                        <Input 
                          placeholder="Введите фамилию"
                          value={personalLastName}
                          onChange={(e) => setPersonalLastName(e.target.value)}
                          data-testid="input-last-name"
                        />
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Дата рождения</Label>
                        {userProfile?.birthDate ? (
                          <>
                            <div className="flex items-center gap-3">
                              <Input 
                                type="text"
                                value={new Date(personalBirthDate).toLocaleDateString("ru-RU")}
                                readOnly
                                disabled
                                className="flex-1 bg-muted cursor-not-allowed"
                                data-testid="input-birth-date"
                              />
                              <Badge variant="secondary" className="whitespace-nowrap">
                                {calculateAge(personalBirthDate)} лет
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">Изменить можно через техподдержку</p>
                          </>
                        ) : (
                          <div className="flex items-center gap-3">
                            <Input 
                              type="date"
                              value={personalBirthDate}
                              onChange={(e) => setPersonalBirthDate(e.target.value)}
                              className="flex-1"
                              data-testid="input-birth-date"
                            />
                            {personalBirthDate && (
                              <Badge variant="secondary" className="whitespace-nowrap">
                                {calculateAge(personalBirthDate)} лет
                              </Badge>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>Пол</Label>
                        {userProfile?.gender ? (
                          <>
                            <div className="flex items-center h-9 px-3 rounded-md border bg-muted cursor-not-allowed">
                              <span className="text-sm text-muted-foreground">{userProfile.gender === "male" ? "Мужчина" : "Женщина"}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">Изменить можно через техподдержку</p>
                          </>
                        ) : (
                          <Select 
                            value={personalGender} 
                            onValueChange={(val) => setPersonalGender(val as "male" | "female")}
                          >
                            <SelectTrigger data-testid="select-gender">
                              <SelectValue placeholder="Выберите пол" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="male">Мужчина</SelectItem>
                              <SelectItem value="female">Женщина</SelectItem>
                            </SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Телефон</Label>
                        <Input 
                          type="tel"
                          value={personalPhone || "Не указан"}
                          readOnly
                          disabled
                          className="bg-muted cursor-not-allowed"
                          data-testid="input-phone"
                        />
                        <p className="text-xs text-muted-foreground">Изменить можно через техподдержку</p>
                      </div>
                      <div className="space-y-2">
                        <Label>Email</Label>
                        <Input 
                          type="email"
                          value={personalEmail || "Не указан"}
                          readOnly
                          disabled
                          className="bg-muted cursor-not-allowed"
                          data-testid="input-email"
                        />
                        <p className="text-xs text-muted-foreground">Изменить можно через техподдержку</p>
                      </div>
                    </div>
                    <Button 
                      onClick={() => updateUserProfileMutation.mutate({
                        firstName: personalFirstName,
                        lastName: personalLastName
                      })}
                      disabled={updateUserProfileMutation.isPending}
                      className="w-full mt-4"
                      data-testid="button-save-personal"
                    >
                      {updateUserProfileMutation.isPending ? "Сохранение..." : "Сохранить личные данные"}
                    </Button>
                  </CardContent>
                </Card>

                {/* Subscription Status */}
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between flex-wrap gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground mb-1">Статус подписки</p>
                        <div className="flex items-center gap-2">
                          <Badge variant={profile?.subscriptionStatus === "active" ? "default" : "secondary"}>
                            {profile?.subscriptionStatus === "active" ? "Активна" : "Неактивна"}
                          </Badge>
                          {profile?.subscriptionPlan && (
                            <span className="text-sm text-muted-foreground">{profile.subscriptionPlan}</span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground mb-1">Баланс</p>
                        <p className="text-2xl font-serif">{parseFloat(profile?.walletBalance || "0").toLocaleString("ru-RU")} ₽</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Upcoming Surprise Countdown */}
                {upcomingSession && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg font-medium flex items-center gap-2">
                        <Clock className="w-5 h-5 text-[#C4A484]" />
                        Скоро
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-4">
                        <p className="text-3xl font-serif text-[#C4A484]">
                          {upcomingSession.scheduledDate 
                            ? Math.max(0, Math.ceil((new Date(upcomingSession.scheduledDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
                            : "?"} дней
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">до особенного момента</p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Latest Order Progress */}
                {latestSession && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg font-medium">Текущий заказ</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm">{latestSession.scheduledDate 
                          ? new Date(latestSession.scheduledDate).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })
                          : "Дата не выбрана"}</span>
                        <Badge>{getStatusLabel(latestSession.status)}</Badge>
                      </div>
                      <Progress value={getProgressValue(latestSession.status)} className="h-2" />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Замысел</span>
                        <span>Производство</span>
                        <span>Доставлено</span>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Quick Actions */}
                <div className="grid md:grid-cols-2 gap-4">
                  <Card className="hover-elevate cursor-pointer" onClick={() => createSessionMutation.mutate()}>
                    <CardContent className="p-6 flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <Plus className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">Создать новый сценарий</p>
                        <p className="text-sm text-muted-foreground">Начните планирование</p>
                      </div>
                    </CardContent>
                  </Card>
                  
                  {completedSessions.length > 0 && (
                    <Card className="hover-elevate cursor-pointer">
                      <CardContent className="p-6 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                          <RefreshCw className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-medium">Повторить прошлый</p>
                          <p className="text-sm text-muted-foreground">На основе предыдущего</p>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            )}

            {/* History Tab */}
            {activeTab === "history" && (
              <div className="max-w-4xl mx-auto space-y-6">
                {/* Filters */}
                <div className="flex items-center gap-4 flex-wrap">
                  <Select defaultValue="all">
                    <SelectTrigger className="w-40" data-testid="filter-status">
                      <SelectValue placeholder="Статус" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Все статусы</SelectItem>
                      <SelectItem value="completed">Завершённые</SelectItem>
                      <SelectItem value="delivered">Доставленные</SelectItem>
                      <SelectItem value="preparing">В подготовке</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select defaultValue="all">
                    <SelectTrigger className="w-32" data-testid="filter-year">
                      <SelectValue placeholder="Год" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Все годы</SelectItem>
                      <SelectItem value="2025">2025</SelectItem>
                      <SelectItem value="2024">2024</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Order Cards */}
                {sessions.length === 0 ? (
                  <div className="text-center py-16">
                    <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Пока нет историй</p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 gap-4">
                    {sessions.map((session) => (
                      <Card key={session.id} className="overflow-visible" data-testid={`card-order-${session.id}`}>
                        <div className="h-32 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                          <Sparkles className="h-8 w-8 text-primary/40" />
                        </div>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h3 className="font-medium">
                              {session.scheduledDate 
                                ? new Date(session.scheduledDate).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })
                                : "Свидание"}
                            </h3>
                            <Badge variant="secondary" className="shrink-0">
                              {getStatusLabel(session.status)}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {parseFloat(session.total || "0").toLocaleString("ru-RU")} ₽
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Partner Profile Tab */}
            {activeTab === "partner" && (
              <div className="max-w-2xl mx-auto space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Search className="h-5 w-5" />
                      Найти партнёра
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Введите код, который вам предоставила ваша партнёрша, чтобы увидеть её предпочтения и вишлист.
                    </p>
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Код партнёра (например: ABC123)"
                        value={partnerCode}
                        onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
                        className="font-mono tracking-widest"
                        data-testid="input-partner-code"
                      />
                      <Button 
                        onClick={() => linkPartnerMutation.mutate(partnerCode)}
                        disabled={!partnerCode || linkPartnerMutation.isPending}
                        data-testid="button-link-partner"
                      >
                        {linkPartnerMutation.isPending ? "..." : "Подключить"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {isPartnerLinked && (
                  <div className="space-y-6">
                    {/* Triggers */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Триггеры партнёра</CardTitle>
                        <CardDescription>Что она любит и не любит</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {partnerProfile?.triggers?.length ? (
                          <ul className="space-y-2">
                            {partnerProfile.triggers.map((trigger, i) => (
                              <li key={i} className="flex items-center gap-2 text-sm">
                                <Sparkles className="h-4 w-4 text-primary" />
                                {trigger}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="text-sm text-muted-foreground">Партнёр пока не поделился триггерами</p>
                        )}
                      </CardContent>
                    </Card>

                    {/* Partner Wishlist */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Её вишлист</CardTitle>
                        <CardDescription>Желания вашего партнёра</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {partnerProfile?.wishlist?.length ? (
                          <div className="space-y-3">
                            {partnerProfile.wishlist.map((item) => (
                              <div key={item.id} className="flex items-center gap-3 p-3 rounded-md bg-muted/30">
                                <Gift className="h-5 w-5 text-primary" />
                                <div>
                                  <p className="font-medium text-sm">{item.title}</p>
                                  {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">Партнёр пока не добавил желания</p>
                        )}
                      </CardContent>
                    </Card>

                    {/* Feedback */}
                    {partnerProfile?.feedback && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Отзыв</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm italic">"{partnerProfile.feedback}"</p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Inspiration Library Tab */}
            {activeTab === "inspiration" && (
              <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center gap-4 flex-wrap">
                  <Button variant="outline" size="sm" className="rounded-full">Сохранённые</Button>
                  <Button variant="ghost" size="sm" className="rounded-full">Черновики</Button>
                  <Button variant="ghost" size="sm" className="rounded-full">Идеи от Aethel</Button>
                </div>

                {savedItems.length === 0 ? (
                  <div className="text-center py-16">
                    <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Сохраните сценарии из каталога</p>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-3 gap-4">
                    {savedItems.map((item) => (
                      <Card key={item.id} data-testid={`card-saved-${item.id}`}>
                        <div className="h-24 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
                          <Sparkles className="h-6 w-6 text-muted-foreground" />
                        </div>
                        <CardContent className="p-4">
                          <h3 className="font-medium text-sm mb-1">{item.title}</h3>
                          <p className="text-xs text-muted-foreground line-clamp-2">{item.description}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Wishlist Tab */}
            {activeTab === "wishlist" && (
              <div className="max-w-2xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-medium">Ваши желания</h2>
                  <Button size="sm" className="rounded-full gap-2">
                    <Plus className="h-4 w-4" /> Добавить
                  </Button>
                </div>

                {wishlist.length === 0 ? (
                  <div className="text-center py-16">
                    <Star className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">Добавьте идеи подарков для себя</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {wishlist.map((item) => (
                      <Card key={item.id} data-testid={`card-wishlist-${item.id}`}>
                        <CardContent className="p-4 flex items-center gap-4">
                          <div className="w-12 h-12 rounded-md bg-muted flex items-center justify-center">
                            <Gift className="h-6 w-6 text-muted-foreground" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{item.title}</p>
                            {item.description && <p className="text-sm text-muted-foreground">{item.description}</p>}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Sizing Info Tab */}
            {activeTab === "sizing" && (
              <div className="max-w-2xl mx-auto space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Размеры одежды</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Размер одежды</Label>
                        <Select defaultValue={profile?.clothingSize || ""}>
                          <SelectTrigger data-testid="select-clothing-size">
                            <SelectValue placeholder="Выберите размер" />
                          </SelectTrigger>
                          <SelectContent>
                            {["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"].map(size => (
                              <SelectItem key={size} value={size}>{size}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Обхват груди</Label>
                        <Input placeholder="см" defaultValue={profile?.chestSize || ""} data-testid="input-chest" />
                      </div>
                      <div className="space-y-2">
                        <Label>Обхват талии</Label>
                        <Input placeholder="см" defaultValue={profile?.waistSize || ""} data-testid="input-waist" />
                      </div>
                      <div className="space-y-2">
                        <Label>Обхват бёдер</Label>
                        <Input placeholder="см" defaultValue={profile?.hipSize || ""} data-testid="input-hip" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Аксессуары</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Размер запястья (для часов/браслетов)</Label>
                        <Input placeholder="см" defaultValue={profile?.wristSize || ""} data-testid="input-wrist" />
                      </div>
                      <div className="space-y-2">
                        <Label>Размер обуви</Label>
                        <Select defaultValue={profile?.shoeSize || ""}>
                          <SelectTrigger data-testid="select-shoe-size">
                            <SelectValue placeholder="Выберите размер" />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.from({ length: 21 }, (_, i) => 33 + i).map(size => (
                              <SelectItem key={size} value={String(size)}>{size}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Предпочтения</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Аллергии</Label>
                      <Input 
                        placeholder="Укажите аллергии (если есть)" 
                        value={allergies}
                        onChange={(e) => setAllergies(e.target.value)}
                        data-testid="input-allergies"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Любимые цветы (растения)</Label>
                      <Input 
                        placeholder="Розы, пионы, тюльпаны..." 
                        value={favoriteFlowers}
                        onChange={(e) => setFavoriteFlowers(e.target.value)}
                        data-testid="input-flowers"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Предпочтения в цвете одежды</Label>
                      <Input 
                        placeholder="Бордовый, белый, чёрный..." 
                        value={clothingColors}
                        onChange={(e) => setClothingColors(e.target.value)}
                        data-testid="input-clothing-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Предпочтения в металле (украшения)</Label>
                      <Select value={metalPreference} onValueChange={setMetalPreference}>
                        <SelectTrigger data-testid="select-metal-preference">
                          <SelectValue placeholder="Выберите металл" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="gold">Золото</SelectItem>
                          <SelectItem value="silver">Серебро</SelectItem>
                          <SelectItem value="costume">Бижутерия</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                <Button 
                  className="w-full rounded-full" 
                  onClick={() => updateProfileMutation.mutate({
                    allergies: allergies || null,
                    favoriteFlowers: favoriteFlowers ? favoriteFlowers.split(",").map(s => s.trim()).filter(Boolean) : [],
                    clothingColorPreferences: clothingColors ? clothingColors.split(",").map(s => s.trim()).filter(Boolean) : [],
                    metalPreference: (metalPreference as "gold" | "silver" | "costume") || null,
                  })}
                  disabled={updateProfileMutation.isPending}
                  data-testid="button-save-sizing"
                >
                  {updateProfileMutation.isPending ? "Сохранение..." : "Сохранить"}
                </Button>
              </div>
            )}

            {/* Address Tab */}
            {activeTab === "address" && (
              <div className="max-w-2xl mx-auto space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Домашний адрес</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Город</Label>
                        <Input placeholder="Москва" defaultValue={profile?.homeCity || ""} data-testid="input-home-city" />
                      </div>
                      <div className="space-y-2">
                        <Label>Улица</Label>
                        <Input placeholder="ул. Пушкина" defaultValue={profile?.homeStreet || ""} data-testid="input-home-street" />
                      </div>
                      <div className="space-y-2">
                        <Label>Дом</Label>
                        <Input placeholder="12" defaultValue={profile?.homeBuilding || ""} data-testid="input-home-building" />
                      </div>
                      <div className="space-y-2">
                        <Label>Этаж</Label>
                        <Input placeholder="5" defaultValue={profile?.homeFloor || ""} data-testid="input-home-floor" />
                      </div>
                      <div className="space-y-2">
                        <Label>Квартира</Label>
                        <Input placeholder="42" defaultValue={profile?.homeApartment || ""} data-testid="input-home-apartment" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Рабочий адрес</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Город</Label>
                        <Input placeholder="Москва" defaultValue={profile?.workCity || ""} data-testid="input-work-city" />
                      </div>
                      <div className="space-y-2">
                        <Label>Улица</Label>
                        <Input placeholder="ул. Ленина" defaultValue={profile?.workStreet || ""} data-testid="input-work-street" />
                      </div>
                      <div className="space-y-2">
                        <Label>Дом</Label>
                        <Input placeholder="1" defaultValue={profile?.workBuilding || ""} data-testid="input-work-building" />
                      </div>
                      <div className="space-y-2">
                        <Label>Этаж</Label>
                        <Input placeholder="10" defaultValue={profile?.workFloor || ""} data-testid="input-work-floor" />
                      </div>
                      <div className="space-y-2">
                        <Label>Квартира/Офис</Label>
                        <Input placeholder="305" defaultValue={profile?.workApartment || ""} data-testid="input-work-apartment" />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Button 
                  className="w-full rounded-full" 
                  onClick={() => updateProfileMutation.mutate({})}
                  data-testid="button-save-address"
                >
                  Сохранить
                </Button>
              </div>
            )}

            {/* Settings Tab */}
            {activeTab === "settings" && (
              <div className="max-w-2xl mx-auto space-y-6">
                {/* Privacy */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Eye className="h-5 w-5" />
                      Конфиденциальность
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">Показывать размеры организатору</p>
                        <p className="text-xs text-muted-foreground">Для подбора подарков</p>
                      </div>
                      <Switch data-testid="switch-show-sizes" />
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">Показывать адрес организатору</p>
                        <p className="text-xs text-muted-foreground">Для доставки</p>
                      </div>
                      <Switch data-testid="switch-show-address" />
                    </div>
                  </CardContent>
                </Card>

                {/* Subscription */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      Подписка и платежи
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">Текущий план</p>
                        <p className="text-xs text-muted-foreground">{profile?.subscriptionPlan || "Базовый"}</p>
                      </div>
                      <Button variant="outline" size="sm">Управление</Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Notifications */}
                <NotificationSettings />

                {/* Taxi Services */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Car className="h-5 w-5" />
                      Привязанные сервисы такси
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-yellow-400 flex items-center justify-center text-black font-bold text-xs">
                          Я
                        </div>
                        <p className="text-sm">Яндекс Go</p>
                      </div>
                      <Button variant="outline" size="sm">Привязать</Button>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-blue-500 flex items-center justify-center text-white font-bold text-xs">
                          С
                        </div>
                        <p className="text-sm">Ситимобил</p>
                      </div>
                      <Button variant="outline" size="sm">Привязать</Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Blacklist */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldAlert className="h-5 w-5" />
                      Чёрный список
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Input 
                        placeholder="Код партнёра"
                        value={blacklistCode}
                        onChange={(e) => setBlacklistCode(e.target.value.toUpperCase())}
                        data-testid="input-blacklist-code"
                      />
                      <Button 
                        variant="outline"
                        onClick={() => blacklistCode && addToBlacklistMutation.mutate({ partnerCode: blacklistCode })}
                        disabled={!blacklistCode || addToBlacklistMutation.isPending}
                        data-testid="button-add-blacklist"
                      >
                        Добавить
                      </Button>
                    </div>
                    {blacklist.length > 0 ? (
                      <div className="space-y-2">
                        {blacklist.map((entry) => (
                          <div key={entry.id} className="flex items-center justify-between p-2 bg-muted rounded-md">
                            <code className="text-sm">{entry.blockedPartnerCode}</code>
                            <Button 
                              variant="ghost" 
                              size="icon"
                              onClick={() => removeFromBlacklistMutation.mutate(entry.id)}
                              data-testid={`button-remove-blacklist-${entry.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-2">Чёрный список пуст</p>
                    )}
                  </CardContent>
                </Card>

                {/* Danger Zone */}
                <Card className="border-destructive/30">
                  <CardContent className="p-6 space-y-4">
                    <a href="/api/logout">
                      <Button variant="outline" className="w-full gap-2" data-testid="button-logout-settings">
                        <LogOut className="h-4 w-4" />
                        Выйти из аккаунта
                      </Button>
                    </a>
                    <Button variant="ghost" className="w-full text-destructive gap-2" data-testid="button-delete-account">
                      <Trash2 className="h-4 w-4" />
                      Удалить аккаунт
                    </Button>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Reviews Tab */}
            {activeTab === "reviews" && (
              <div className="max-w-2xl mx-auto space-y-6">
                {/* Submit Review */}
                <Card>
                  <CardHeader>
                    <CardTitle>Оставить отзыв</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Выберите заказ</Label>
                      <Select 
                        value={reviewingSessionId || ""} 
                        onValueChange={setReviewingSessionId}
                      >
                        <SelectTrigger data-testid="select-review-session">
                          <SelectValue placeholder="Выберите завершённый заказ" />
                        </SelectTrigger>
                        <SelectContent>
                          {sessions
                            .filter(s => s.status === "completed" && !reviews.some(r => r.sessionId === s.id))
                            .map((session) => (
                              <SelectItem key={session.id} value={session.id}>
                                {session.scheduledDate 
                                  ? new Date(session.scheduledDate).toLocaleDateString("ru-RU")
                                  : "Без даты"}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {reviewingSessionId && (
                      <>
                        <div className="space-y-2">
                          <Label>Оценка</Label>
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Button 
                                key={star}
                                variant="ghost" 
                                size="icon"
                                onClick={() => setReviewRating(star)}
                                className={reviewRating >= star ? "text-[#C4A484]" : "text-muted-foreground"}
                                data-testid={`button-rating-${star}`}
                              >
                                <Star className={`h-6 w-6 ${reviewRating >= star ? "fill-current" : ""}`} />
                              </Button>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>Заголовок</Label>
                          <Input 
                            placeholder="Коротко о впечатлениях"
                            value={reviewTitle}
                            onChange={(e) => setReviewTitle(e.target.value)}
                            data-testid="input-review-title"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Отзыв</Label>
                          <Input 
                            placeholder="Расскажите подробнее..."
                            value={reviewBody}
                            onChange={(e) => setReviewBody(e.target.value)}
                            data-testid="input-review-body"
                          />
                        </div>
                        <Button 
                          className="w-full"
                          onClick={() => reviewingSessionId && submitReviewMutation.mutate({
                            sessionId: reviewingSessionId,
                            rating: reviewRating,
                            title: reviewTitle || undefined,
                            body: reviewBody || undefined,
                          })}
                          disabled={submitReviewMutation.isPending}
                          data-testid="button-submit-review"
                        >
                          Отправить отзыв
                        </Button>
                      </>
                    )}
                  </CardContent>
                </Card>

                {/* My Reviews */}
                <Card>
                  <CardHeader>
                    <CardTitle>Мои отзывы</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {reviews.length === 0 ? (
                      <p className="text-center text-muted-foreground py-4">У вас пока нет отзывов</p>
                    ) : (
                      <div className="space-y-4">
                        {reviews.map((review) => (
                          <div key={review.id} className="p-4 bg-muted rounded-md space-y-2">
                            <div className="flex items-center gap-2">
                              <div className="flex">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <Star 
                                    key={star} 
                                    className={`h-4 w-4 ${review.rating >= star ? "text-[#C4A484] fill-current" : "text-muted-foreground"}`} 
                                  />
                                ))}
                              </div>
                              <span className="text-xs text-muted-foreground">
                                {new Date(review.createdAt).toLocaleDateString("ru-RU")}
                              </span>
                            </div>
                            {review.title && <p className="font-medium text-sm">{review.title}</p>}
                            {review.body && <p className="text-sm text-muted-foreground">{review.body}</p>}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </main>
      </div>

      <Dialog open={showNotificationModal} onOpenChange={setShowNotificationModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-cormorant text-2xl text-center">
              Включите свет в кулуарах
            </DialogTitle>
            <DialogDescription className="text-center pt-4 text-base leading-relaxed">
              Истории любят быть рассказанными вовремя. Разрешите уведомления — и мы будем шептать вам на ухо о ходе приготовлений, доставке сюрпризов и важных деталях. Тайно и по делу.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center space-x-3 py-4">
            <Checkbox 
              id="notification-consent-patron" 
              checked={notificationConsent}
              onCheckedChange={(checked) => setNotificationConsent(checked === true)}
              data-testid="checkbox-notification-consent"
            />
            <label 
              htmlFor="notification-consent-patron" 
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              Войти в круг посвящённых
            </label>
          </div>
          <DialogFooter>
            <Button 
              onClick={() => {
                if (notificationConsent) {
                  updateProfileMutation.mutate({ 
                    notificationSettings: { 
                      ...profile?.notificationSettings, 
                      email: true, 
                      sms: true 
                    } as any
                  });
                }
                setShowNotificationModal(false);
                setNotificationConsent(false);
              }}
              className="w-full"
              data-testid="button-confirm-notifications"
            >
              {notificationConsent ? "Подтвердить" : "Закрыть"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
