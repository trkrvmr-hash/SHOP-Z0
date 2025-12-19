import { useState, useEffect, useMemo, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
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
  CreditCard, Bell, Car, Trash2, RefreshCw, Lock, Eye, EyeOff, Copy,
  MessageSquare, Clock, ShieldAlert, Camera, Menu, Search, Shield,
  FileText, Image as ImageIcon, Edit, Handshake, ExternalLink, Globe, Package
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { RecipientProfile, DateSession, WishlistItem, RecipientSavedItem, UserProfile, SiteContent, Banner, Scenario, PublishedStory, SupportTicket, Partner, ExperienceOption } from "@shared/schema";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { NotificationSettings } from "@/components/notification-settings";
import { NotificationBell } from "@/components/notification-bell";

type TabType = "dashboard" | "history" | "partner" | "inspiration" | "wishlist" | "sizing" | "address" | "settings" | "reviews" | "domain" | "partnerDash";

const TABS: { id: TabType; label: string; sublabel: string; icon: typeof Home; adminOnly?: boolean; partnerOrAdmin?: boolean }[] = [
  { id: "dashboard", label: "Главная", sublabel: "Информационная панель", icon: Home },
  { id: "history", label: "Мои истории", sublabel: "Архив заказов", icon: History },
  { id: "partner", label: "Его профиль", sublabel: "Профиль партнёра", icon: User },
  { id: "inspiration", label: "Библиотека", sublabel: "Вдохновение", icon: BookOpen },
  { id: "wishlist", label: "Вишлист", sublabel: "Ваши желания", icon: Star },
  { id: "sizing", label: "Инфо", sublabel: "Размеры", icon: Ruler },
  { id: "address", label: "Адрес", sublabel: "Контактные данные", icon: MapPin },
  { id: "settings", label: "Настройки", sublabel: "Безопасность", icon: Settings },
  { id: "reviews", label: "Отзывы", sublabel: "Ваши отзывы", icon: MessageSquare },
  { id: "partnerDash", label: "Партнерская", sublabel: "Кабинет партнёра", icon: Handshake, partnerOrAdmin: true },
  { id: "domain", label: "Владения", sublabel: "Управление", icon: CreditCard, adminOnly: true },
];

const FLATTERING_TITLES = [
  "богиня",
  "великолепная", 
  "красавица",
  "прекрасная",
  "восхитительная",
  "неотразимая",
  "очаровательная",
];

export default function RecipientDashboard() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  
  const flatteringTitle = useMemo(() => {
    return FLATTERING_TITLES[Math.floor(Math.random() * FLATTERING_TITLES.length)];
  }, []);
  const [activeTab, setActiveTab] = useState<TabType>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [partnerCode, setPartnerCode] = useState("");
  const [blacklistCode, setBlacklistCode] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [wishlistFilter, setWishlistFilter] = useState<string>("all");
  const [wishlistFolder, setWishlistFolder] = useState<string>("public");
  const [wishlistType, setWishlistType] = useState<"gifts" | "scenarios">("gifts");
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

  const { data: userProfile } = useQuery<UserProfile>({
    queryKey: ["/api/user-profile"],
    enabled: isAuthenticated,
  });

  const visibleTabs = useMemo(() => {
    return TABS.filter(tab => {
      if (tab.adminOnly) return userProfile?.isAdmin;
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

  // Auto-open "Владения" tab for admin users
  useEffect(() => {
    if (userProfile?.isAdmin && activeTab === "dashboard") {
      setActiveTab("domain");
    }
  }, [userProfile?.isAdmin]);

  const { data: profile, isLoading: profileLoading } = useQuery<RecipientProfile>({
    queryKey: ["/api/recipient-profile"],
    enabled: isAuthenticated,
  });
  
  const isPartnerLinked = Boolean(profile?.linkedPatronCode);

  const { data: sessions = [] } = useQuery<DateSession[]>({
    queryKey: ["/api/date-sessions"],
    enabled: isAuthenticated,
  });

  const { data: savedItems = [] } = useQuery<RecipientSavedItem[]>({
    queryKey: ["/api/recipient/saved-items"],
    enabled: isAuthenticated,
  });

  const { data: wishlist = [] } = useQuery<WishlistItem[]>({
    queryKey: ["/api/wishlist"],
    enabled: isAuthenticated,
  });

  const { data: partnerProfile } = useQuery<{ triggers: string[]; wishlist: WishlistItem[]; feedback: string } | null>({
    queryKey: ["/api/recipient/partner-profile"],
    enabled: isAuthenticated && isPartnerLinked,
  });

  const { data: upcomingSession } = useQuery<DateSession | null>({
    queryKey: ["/api/upcoming-session?role=recipient"],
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

  // Admin queries
  const [adminSection, setAdminSection] = useState<"overview" | "users" | "orders" | "boxes" | "scenarios" | "stories" | "support" | "partners" | "products">("overview");
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [adminUserFilter, setAdminUserFilter] = useState<"all" | "patron" | "recipient">("all");
  const [adminOrderFilter, setAdminOrderFilter] = useState<string>("all");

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

  const { data: allBoxes = [] } = useQuery<{ id: string; name: string; description?: string; basePrice?: string; isActive?: boolean }[]>({
    queryKey: ["/api/admin/boxes"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: allScenarios = [] } = useQuery<Scenario[]>({
    queryKey: ["/api/admin/scenarios"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: scenarioCategories = [] } = useQuery<{ id: string; name: string; slug: string; isActive: boolean; displayOrder: number }[]>({
    queryKey: ["/api/admin/scenario-categories"],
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

  const { data: allPartners = [] } = useQuery<Partner[]>({
    queryKey: ["/api/admin/partners"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const { data: allProducts = [] } = useQuery<ExperienceOption[]>({
    queryKey: ["/api/admin/products"],
    enabled: isAuthenticated && !!userProfile?.isAdmin,
  });

  const filteredAdminUsers = useMemo(() => {
    let users = allUsers;
    if (adminUserFilter !== "all") {
      users = users.filter(u => u.gender === (adminUserFilter === "patron" ? "male" : "female"));
    }
    if (adminSearchQuery) {
      const query = adminSearchQuery.toLowerCase();
      users = users.filter(u => 
        u.firstName?.toLowerCase().includes(query) ||
        u.lastName?.toLowerCase().includes(query) ||
        u.email?.toLowerCase().includes(query) ||
        u.phone?.includes(query)
      );
    }
    return users;
  }, [allUsers, adminUserFilter, adminSearchQuery]);

  const filteredAdminOrders = useMemo(() => {
    let orders = allOrders;
    if (adminOrderFilter !== "all") {
      orders = orders.filter(o => o.status === adminOrderFilter);
    }
    return orders;
  }, [allOrders, adminOrderFilter]);

  const adminStats = useMemo(() => ({
    totalUsers: allUsers.length,
    activeOrders: allOrders.filter(o => ["paid", "preparing", "delivered"].includes(o.status)).length,
    pendingTickets: supportTickets.filter(t => t.status === "open").length,
    revenue: allOrders.filter(o => o.paidAt).reduce((sum, o) => sum + parseFloat(o.total || "0"), 0),
  }), [allUsers, allOrders, supportTickets]);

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

  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserPhone, setNewUserPhone] = useState("");
  const [newUserFirstName, setNewUserFirstName] = useState("");
  const [newUserLastName, setNewUserLastName] = useState("");
  const [newUserGender, setNewUserGender] = useState<"male" | "female">("female");
  const [newUserBirthDate, setNewUserBirthDate] = useState("");

  const createUserMutation = useMutation({
    mutationFn: async (data: { email: string; phone: string; firstName?: string; lastName?: string; gender: string; birthDate?: string }) => {
      const res = await apiRequest("POST", "/api/admin/create-user", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/all-users"] });
      toast({ title: "Пользователь создан" });
      setShowAddUserModal(false);
      setNewUserEmail("");
      setNewUserPhone("");
      setNewUserFirstName("");
      setNewUserLastName("");
      setNewUserGender("female");
      setNewUserBirthDate("");
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  // Scenario management state
  const [adminScenarioCategoryFilter, setAdminScenarioCategoryFilter] = useState("all");
  const [showAddScenarioModal, setShowAddScenarioModal] = useState(false);
  const [showEditScenarioModal, setShowEditScenarioModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [editingScenario, setEditingScenario] = useState<Scenario | null>(null);
  const [newScenarioName, setNewScenarioName] = useState("");
  const [newScenarioDescription, setNewScenarioDescription] = useState("");
  const [newScenarioMinPrice, setNewScenarioMinPrice] = useState("");
  const [newScenarioMaxPrice, setNewScenarioMaxPrice] = useState("");
  const [newScenarioCategoryId, setNewScenarioCategoryId] = useState("");
  const [newScenarioImageUrl, setNewScenarioImageUrl] = useState("");
  const [newScenarioIncludedOptions, setNewScenarioIncludedOptions] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategorySlug, setNewCategorySlug] = useState("");

  const createScenarioMutation = useMutation({
    mutationFn: async (data: { name: string; description?: string; minPrice?: string; maxPrice?: string; categoryId?: string; imageUrl?: string; includedOptions?: string[] }) => {
      const res = await apiRequest("POST", "/api/admin/scenarios", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/scenarios"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scenarios"] });
      toast({ title: "Сценарий создан" });
      setShowAddScenarioModal(false);
      setNewScenarioName("");
      setNewScenarioDescription("");
      setNewScenarioMinPrice("");
      setNewScenarioMaxPrice("");
      setNewScenarioCategoryId("");
      setNewScenarioImageUrl("");
      setNewScenarioIncludedOptions("");
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const updateScenarioMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<{ name: string; description: string; minPrice: string; maxPrice: string; categoryId: string; imageUrl: string; includedOptions: string[]; isActive: boolean; isTemporarilyUnavailable: boolean }> }) => {
      const res = await apiRequest("PATCH", `/api/admin/scenarios/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/scenarios"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scenarios"] });
      toast({ title: "Сценарий обновлён" });
      setShowEditScenarioModal(false);
      setEditingScenario(null);
      setNewScenarioImageUrl("");
      setNewScenarioIncludedOptions("");
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const deleteScenarioMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/admin/scenarios/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/scenarios"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scenarios"] });
      toast({ title: "Сценарий удалён" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: async (data: { name: string; slug: string }) => {
      const res = await apiRequest("POST", "/api/admin/scenario-categories", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/scenario-categories"] });
      toast({ title: "Категория создана" });
      setShowAddCategoryModal(false);
      setNewCategoryName("");
      setNewCategorySlug("");
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<{ name: string; slug: string; isActive: boolean }> }) => {
      const res = await apiRequest("PATCH", `/api/admin/scenario-categories/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/scenario-categories"] });
      toast({ title: "Категория обновлена" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/admin/scenario-categories/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/scenario-categories"] });
      toast({ title: "Категория удалена" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  // Box management state
  const [showAddBoxModal, setShowAddBoxModal] = useState(false);
  const [showEditBoxModal, setShowEditBoxModal] = useState(false);
  const [editingBox, setEditingBox] = useState<any | null>(null);
  const [newBoxName, setNewBoxName] = useState("");
  const [newBoxDescription, setNewBoxDescription] = useState("");
  const [newBoxPrice, setNewBoxPrice] = useState("");
  const [newBoxIncludedItems, setNewBoxIncludedItems] = useState("");
  const [newBoxSizes, setNewBoxSizes] = useState<string[]>([]);
  const [newBoxShoeSizes, setNewBoxShoeSizes] = useState<string[]>([]);

  // Partner management state
  const [showAddPartnerModal, setShowAddPartnerModal] = useState(false);
  const [showEditPartnerModal, setShowEditPartnerModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<Partner | null>(null);
  const [newPartnerName, setNewPartnerName] = useState("");
  const [newPartnerDescription, setNewPartnerDescription] = useState("");
  const [newPartnerLogoUrl, setNewPartnerLogoUrl] = useState("");
  const [newPartnerWebsiteUrl, setNewPartnerWebsiteUrl] = useState("");
  const [newPartnerCategory, setNewPartnerCategory] = useState("");

  const createBoxMutation = useMutation({
    mutationFn: async (data: { name: string; description?: string; basePrice: string }) => {
      const res = await apiRequest("POST", "/api/admin/boxes", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/boxes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/date-templates"] });
      toast({ title: "Бокс создан" });
      setShowAddBoxModal(false);
      setNewBoxName("");
      setNewBoxDescription("");
      setNewBoxPrice("");
      setNewBoxIncludedItems("");
      setNewBoxSizes([]);
      setNewBoxShoeSizes([]);
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const updateBoxMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<{ name: string; description: string; basePrice: string; isActive: boolean; includedItems: string[] | null; availableSizes: string[] | null; availableShoeSizes: string[] | null }> }) => {
      const res = await apiRequest("PATCH", `/api/admin/boxes/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/boxes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/date-templates"] });
      toast({ title: "Бокс обновлён" });
      setShowEditBoxModal(false);
      setEditingBox(null);
      setNewBoxIncludedItems("");
      setNewBoxSizes([]);
      setNewBoxShoeSizes([]);
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const deleteBoxMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/admin/boxes/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/boxes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/date-templates"] });
      toast({ title: "Бокс удалён" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  // Partner mutations
  const createPartnerMutation = useMutation({
    mutationFn: async (data: { name: string; description?: string; logoUrl?: string; websiteUrl?: string; category?: string }) => {
      const res = await apiRequest("POST", "/api/admin/partners", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Партнёр добавлен" });
      setShowAddPartnerModal(false);
      setNewPartnerName("");
      setNewPartnerDescription("");
      setNewPartnerLogoUrl("");
      setNewPartnerWebsiteUrl("");
      setNewPartnerCategory("");
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const updatePartnerMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<{ name: string; description: string; logoUrl: string; websiteUrl: string; category: string; isActive: boolean }> }) => {
      const res = await apiRequest("PATCH", `/api/admin/partners/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Партнёр обновлён" });
      setShowEditPartnerModal(false);
      setEditingPartner(null);
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const deletePartnerMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/admin/partners/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/partners"] });
      toast({ title: "Партнёр удалён" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  // Product management state
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [showEditProductModal, setShowEditProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ExperienceOption | null>(null);
  const [newProductName, setNewProductName] = useState("");
  const [newProductDescription, setNewProductDescription] = useState("");
  const [newProductPrice, setNewProductPrice] = useState("");
  const [newProductCategory, setNewProductCategory] = useState<string>("dress");
  const [newProductPartnerId, setNewProductPartnerId] = useState("");

  const createProductMutation = useMutation({
    mutationFn: async (data: { name: string; description?: string; price: string; category: string; partnerId?: string }) => {
      const res = await apiRequest("POST", "/api/admin/products", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Товар добавлен" });
      setShowAddProductModal(false);
      setNewProductName("");
      setNewProductDescription("");
      setNewProductPrice("");
      setNewProductCategory("dress");
      setNewProductPartnerId("");
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<{ name: string; description: string; price: string; category: string; partnerId: string; isActive: boolean }> }) => {
      const res = await apiRequest("PATCH", `/api/admin/products/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Товар обновлён" });
      setShowEditProductModal(false);
      setEditingProduct(null);
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/admin/products/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/products"] });
      toast({ title: "Товар удалён" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    },
  });

  const filteredScenarios = useMemo(() => {
    if (adminScenarioCategoryFilter === "all") return allScenarios;
    return allScenarios.filter(s => s.categoryId === adminScenarioCategoryFilter);
  }, [allScenarios, adminScenarioCategoryFilter]);

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      draft: "bg-gray-100 text-gray-600 border-gray-300",
      pending_payment: "bg-yellow-100 text-yellow-700 border-yellow-300",
      paid: "bg-green-100 text-green-700 border-green-300",
      preparing: "bg-blue-100 text-blue-700 border-blue-300",
      delivered: "bg-purple-100 text-purple-700 border-purple-300",
      completed: "bg-emerald-100 text-emerald-700 border-emerald-300",
      cancelled: "bg-red-100 text-red-700 border-red-300",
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
      <Badge variant="outline" className={styles[status] || "bg-gray-100"}>
        {labels[status] || status}
      </Badge>
    );
  };

  useEffect(() => {
    if (userProfile) {
      setPersonalFirstName(userProfile.firstName || "");
      setPersonalLastName(userProfile.lastName || "");
      setPersonalBirthDate(userProfile.birthDate ? new Date(userProfile.birthDate).toISOString().split('T')[0] : "");
      setPersonalGender((userProfile.gender as "male" | "female") || "");
      setPersonalPhone(userProfile.phone || "");
      setPersonalEmail(userProfile.email || "");
    }
  }, [userProfile]);

  // Redirect to correct dashboard based on gender
  useEffect(() => {
    if (userProfile?.gender === "male") {
      setLocation("/patron");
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

  const updateProfileMutation = useMutation({
    mutationFn: async (data: Partial<RecipientProfile>) => {
      const res = await apiRequest("PATCH", "/api/recipient-profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipient-profile"] });
      toast({ title: "Сохранено", description: "Профиль обновлён" });
    },
  });

  const updateUserProfileMutation = useMutation({
    mutationFn: async (data: { firstName?: string; lastName?: string; birthDate?: string; gender?: string; phone?: string; email?: string }) => {
      const res = await apiRequest("PATCH", "/api/user-profile", data);
      return res.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-profile"] });
      toast({ title: "Сохранено", description: "Личные данные обновлены" });
      
      const hadPhoneBefore = userProfile?.phone;
      const hadEmailBefore = userProfile?.email;
      const isAddingPhone = variables.phone && !hadPhoneBefore;
      const isAddingEmail = variables.email && !hadEmailBefore;
      
      if (isAddingPhone || isAddingEmail) {
        setShowNotificationModal(true);
      }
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
      const res = await apiRequest("POST", "/api/recipient/partner-link", { code });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipient-profile"] });
      queryClient.invalidateQueries({ queryKey: ["/api/recipient/partner-profile"] });
      toast({ title: "Успешно", description: "Партнёр подключен" });
    },
    onError: () => {
      toast({ title: "Ошибка", description: "Неверный код партнёра", variant: "destructive" });
    },
  });

  const addWishlistMutation = useMutation({
    mutationFn: async (data: { title: string; description?: string }) => {
      const res = await apiRequest("POST", "/api/wishlist", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
      toast({ title: "Добавлено", description: "Желание добавлено в вишлист" });
    },
  });

  const deleteWishlistMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/wishlist/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/wishlist"] });
    },
  });

  const saveDraftMutation = useMutation({
    mutationFn: async (data: { title: string; description?: string; type: string }) => {
      const res = await apiRequest("POST", "/api/recipient/saved-items", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipient/saved-items"] });
      toast({ title: "Сохранено", description: "Идея добавлена в библиотеку" });
    },
  });

  const deleteSavedMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/recipient/saved-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recipient/saved-items"] });
    },
  });

  const addToBlacklistMutation = useMutation({
    mutationFn: async (data: { partnerCode: string; reason?: string }) => {
      const res = await apiRequest("POST", "/api/blacklist", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/blacklist"] });
      toast({ title: "Добавлено", description: "Партнёр добавлен в чёрный список" });
      setBlacklistCode("");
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

  const sosTaxiMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/sos-taxi", {});
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "SOS", description: "Запрос на такси отправлен" });
    },
  });

  const submitReviewMutation = useMutation({
    mutationFn: async (data: { sessionId: string; rating: number; title?: string; body?: string }) => {
      const res = await apiRequest("POST", "/api/reviews", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      toast({ title: "Спасибо", description: "Ваш отзыв сохранён" });
      setReviewRating(5);
      setReviewTitle("");
      setReviewBody("");
      setReviewingSessionId(null);
    },
  });

  if (authLoading || profileLoading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center">
        <div className="text-center space-y-4">
          <Skeleton className="h-12 w-48 mx-auto" />
          <Skeleton className="h-6 w-32 mx-auto" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CardTitle className="font-cormorant text-2xl">Требуется авторизация</CardTitle>
            <CardDescription>Войдите для доступа к личному кабинету</CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full bg-[#C4A484]" onClick={() => setLocation("/api/login")}>
              Войти
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const copyShareCode = () => {
    if (profile?.shareCode) {
      navigator.clipboard.writeText(profile.shareCode);
      toast({ title: "Скопировано", description: "Код скопирован в буфер обмена" });
    }
  };

  const activeSession = sessions.find(s => ["draft", "pending_payment", "paid", "preparing"].includes(s.status));

  const getStatusProgress = (status: string) => {
    switch (status) {
      case "draft": return 10;
      case "pending_payment": return 25;
      case "paid": return 50;
      case "preparing": return 75;
      case "delivered": return 90;
      case "completed": return 100;
      default: return 0;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "draft": return "Замысел";
      case "pending_payment": return "Ожидает оплаты";
      case "paid": return "Оплачено";
      case "preparing": return "Производство";
      case "delivered": return "Доставлено";
      case "completed": return "Завершено";
      case "cancelled": return "Отменено";
      default: return status;
    }
  };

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

        <main className="flex-1 overflow-auto">
          <div className="p-6 max-w-4xl mx-auto">
            <div className="flex flex-col items-center mb-8">
              <button 
                onClick={() => setLocation("/")} 
                className="flex items-center justify-center gap-2 hover-elevate active-elevate-2 rounded-xl p-3 mb-4"
                data-testid="link-logo-home"
              >
                <Heart className="w-5 h-5 text-[#8B6B7B] fill-[#8B6B7B]/20" />
                <span className="font-cormorant text-2xl tracking-[0.2em] text-[#5A5A5A] uppercase">Aethel</span>
              </button>
              <h2 className="font-cormorant text-2xl font-light text-[#0A1628]/70">
                {TABS.find(t => t.id === activeTab)?.label}
              </h2>
            </div>

            {activeTab === "dashboard" && (
              <div className="space-y-6">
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
                          <AvatarImage src={userProfile?.avatarUrl || user?.profileImageUrl || ""} alt={userProfile?.firstName || user?.firstName || "Аватар"} />
                          <AvatarFallback className="bg-[#E8D5D0] text-[#0A1628] text-3xl font-cormorant font-semibold">
                            {(userProfile?.firstName?.[0] || user?.firstName?.[0] || "A").toUpperCase()}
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
                        <div className="flex items-center justify-center gap-2 mb-1">
                          <p className="text-[#C4A484] text-sm uppercase tracking-widest">{flatteringTitle}</p>
                          {userProfile?.isAdmin && (
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-[#722F37] text-[#722F37]">
                              Админ
                            </Badge>
                          )}
                        </div>
                        <h2 className="font-cormorant text-3xl font-semibold text-[#0A1628]">
                          Добро пожаловать{userProfile?.firstName || user?.firstName ? `, ${userProfile?.firstName || user?.firstName}` : ""}
                        </h2>
                        <p className="text-[#0A1628]/60 mt-1">Ваш личный кабинет готов к использованию</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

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
                              <span className="text-sm text-muted-foreground">{userProfile.gender === "female" ? "Женщина" : "Мужчина"}</span>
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
                              <SelectItem value="female">Женщина</SelectItem>
                              <SelectItem value="male">Мужчина</SelectItem>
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

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between gap-2">
                    <div>
                      <CardTitle className="font-cormorant">Статус подписки</CardTitle>
                      <CardDescription>Ваш текущий план</CardDescription>
                    </div>
                    <Badge variant={profile?.subscriptionStatus === "active" ? "default" : "secondary"}>
                      {profile?.subscriptionStatus === "active" ? "Активна" : "Неактивна"}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium">{profile?.subscriptionPlan || "Бесплатный"}</p>
                        <p className="text-sm text-muted-foreground">
                          Баланс: {profile?.walletBalance || "0"} руб.
                        </p>
                      </div>
                      <Button variant="outline" size="sm">
                        <CreditCard className="w-4 h-4 mr-2" />
                        Управление
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {upcomingSession && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-cormorant flex items-center gap-2">
                        <Clock className="w-5 h-5 text-[#C4A484]" />
                        Скоро
                      </CardTitle>
                      <CardDescription>Готовится сюрприз для вас</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="text-center py-4">
                        <p className="text-2xl font-cormorant text-[#C4A484]">
                          {upcomingSession.scheduledDate 
                            ? Math.max(0, Math.ceil((new Date(upcomingSession.scheduledDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
                            : "?"} дней
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">до особенного момента</p>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {activeSession && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="font-cormorant">Активный заказ</CardTitle>
                      <CardDescription>Романтический вечер</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Замысел</span>
                          <span>Производство</span>
                          <span>Доставлено</span>
                        </div>
                        <Progress value={getStatusProgress(activeSession.status)} className="h-2" />
                      </div>
                      <Badge>{getStatusLabel(activeSession.status)}</Badge>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Ваш код для партнёра</CardTitle>
                    <CardDescription>Поделитесь этим кодом, чтобы получать сюрпризы</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 px-4 py-2 bg-muted rounded-md font-mono text-lg text-center">
                        {profile?.shareCode || "—"}
                      </code>
                      <Button size="icon" variant="outline" onClick={copyShareCode} data-testid="button-copy-code">
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="hover-elevate cursor-pointer" onClick={() => setActiveTab("wishlist")}>
                    <CardContent className="p-6 flex items-center gap-4">
                      <div className="p-3 rounded-full bg-[#E8D5D0]">
                        <Gift className="w-6 h-6 text-[#C4A484]" />
                      </div>
                      <div>
                        <p className="font-medium">Добавить желание</p>
                        <p className="text-sm text-muted-foreground">В ваш вишлист</p>
                      </div>
                      <ArrowRight className="w-5 h-5 ml-auto text-muted-foreground" />
                    </CardContent>
                  </Card>
                  <Card className="hover-elevate cursor-pointer" onClick={() => setActiveTab("sizing")}>
                    <CardContent className="p-6 flex items-center gap-4">
                      <div className="p-3 rounded-full bg-[#C4A484]/20">
                        <Ruler className="w-6 h-6 text-[#C4A484]" />
                      </div>
                      <div>
                        <p className="font-medium">Обновить размеры</p>
                        <p className="text-sm text-muted-foreground">Для идеальных подарков</p>
                      </div>
                      <ArrowRight className="w-5 h-5 ml-auto text-muted-foreground" />
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === "history" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <p className="text-muted-foreground">Архив ваших историй</p>
                  <Select defaultValue="all">
                    <SelectTrigger className="w-40" data-testid="select-status-filter">
                      <SelectValue placeholder="Статус" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Все</SelectItem>
                      <SelectItem value="completed">Завершённые</SelectItem>
                      <SelectItem value="cancelled">Отменённые</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {sessions.length === 0 ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <History className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">Пока нет историй</p>
                    </CardContent>
                  </Card>
                ) : (
                  sessions.map(session => (
                    <Card key={session.id} className="hover-elevate">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div className="w-16 h-16 rounded-md bg-[#E8D5D0] flex items-center justify-center">
                          <Sparkles className="w-6 h-6 text-[#C4A484]" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">Романтический вечер</p>
                          <p className="text-sm text-muted-foreground">
                            {session.scheduledDate ? new Date(session.scheduledDate).toLocaleDateString("ru") : "Дата не указана"}
                          </p>
                        </div>
                        <Badge variant={session.status === "completed" ? "default" : "secondary"}>
                          {getStatusLabel(session.status)}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            )}

            {activeTab === "partner" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant flex items-center gap-2">
                      <Search className="w-5 h-5" />
                      Найти партнёра
                    </CardTitle>
                    <CardDescription>
                      Введите код вашего партнёра, чтобы увидеть его предпочтения
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Введите код партнёра"
                        value={partnerCode}
                        onChange={(e) => setPartnerCode(e.target.value.toUpperCase())}
                        className="font-mono"
                        data-testid="input-partner-code"
                      />
                      <Button 
                        onClick={() => linkPartnerMutation.mutate(partnerCode)}
                        disabled={!partnerCode || linkPartnerMutation.isPending}
                        className="bg-[#C4A484]"
                        data-testid="button-link-partner"
                      >
                        {linkPartnerMutation.isPending ? "..." : "Подключить"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {isPartnerLinked && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="font-cormorant">Триггеры партнёра</CardTitle>
                        <CardDescription>Что он любит и не любит</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {partnerProfile?.triggers?.length ? (
                          <div className="flex flex-wrap gap-2">
                            {partnerProfile.triggers.map((trigger, i) => (
                              <Badge key={i} variant="outline">{trigger}</Badge>
                            ))}
                          </div>
                        ) : (
                          <p className="text-muted-foreground text-center py-4">
                            Партнёр пока не поделился триггерами
                          </p>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="font-cormorant">Его вишлист</CardTitle>
                        <CardDescription>Желания вашего партнёра</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {partnerProfile?.wishlist?.length ? (
                          <div className="space-y-2">
                            {partnerProfile.wishlist.map((item) => (
                              <div key={item.id} className="flex items-center gap-2 p-2 bg-muted/50 rounded-md">
                                <Gift className="w-4 h-4 text-muted-foreground" />
                                <span>{item.title}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-muted-foreground text-center py-4">
                            Партнёр пока не добавил желания
                          </p>
                        )}
                      </CardContent>
                    </Card>

                    {partnerProfile?.feedback && (
                      <Card>
                        <CardHeader>
                          <CardTitle className="font-cormorant">Отзыв о сюрпризах</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-muted-foreground italic">"{partnerProfile.feedback}"</p>
                        </CardContent>
                      </Card>
                    )}
                  </>
                )}
              </div>
            )}

            {activeTab === "inspiration" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-muted-foreground">Сохранённые идеи и сценарии</p>
                  <Button 
                    onClick={() => {
                      const title = prompt("Название идеи:");
                      if (title) saveDraftMutation.mutate({ title, type: "draft" });
                    }}
                    className="bg-[#C4A484]"
                    data-testid="button-add-idea"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Новая идея
                  </Button>
                </div>

                <div className="grid gap-4">
                  <h3 className="font-medium text-lg">Сохранённые сценарии</h3>
                  {savedItems.filter(i => i.type === "template").length === 0 ? (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <BookOpen className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">Нет сохранённых сценариев</p>
                      </CardContent>
                    </Card>
                  ) : (
                    savedItems.filter(i => i.type === "template").map(item => (
                      <Card key={item.id}>
                        <CardContent className="p-4 flex items-center gap-4">
                          <div className="flex-1">
                            <p className="font-medium">{item.title}</p>
                            <p className="text-sm text-muted-foreground">{item.description}</p>
                          </div>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => deleteSavedMutation.mutate(item.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))
                  )}

                  <h3 className="font-medium text-lg mt-6">Мои черновики</h3>
                  {savedItems.filter(i => i.type === "draft").length === 0 ? (
                    <Card>
                      <CardContent className="p-8 text-center">
                        <Sparkles className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                        <p className="text-muted-foreground">Нет черновиков</p>
                      </CardContent>
                    </Card>
                  ) : (
                    savedItems.filter(i => i.type === "draft").map(item => (
                      <Card key={item.id}>
                        <CardContent className="p-4 flex items-center gap-4">
                          <div className="flex-1">
                            <p className="font-medium">{item.title}</p>
                            <p className="text-sm text-muted-foreground">{item.description}</p>
                          </div>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => deleteSavedMutation.mutate(item.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </CardContent>
                      </Card>
                    ))
                  )}

                  <h3 className="font-medium text-lg mt-6">Идеи от кураторов Aethel</h3>
                  <Card>
                    <CardContent className="p-8 text-center">
                      <Heart className="w-8 h-8 mx-auto text-[#C4A484] mb-2" />
                      <p className="text-muted-foreground">Скоро появятся эксклюзивные идеи</p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === "wishlist" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <p className="text-muted-foreground">Ваши желания для идеальных сюрпризов</p>
                  <Button 
                    onClick={() => {
                      const title = prompt("Что вы хотите?");
                      if (title) addWishlistMutation.mutate({ title });
                    }}
                    className="bg-[#C4A484]"
                    data-testid="button-add-wish"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Добавить желание
                  </Button>
                </div>

                {/* Type tabs - Gifts vs Scenarios */}
                <div className="flex gap-2 mb-4">
                  <Button
                    variant={wishlistType === "gifts" ? "default" : "outline"}
                    onClick={() => setWishlistType("gifts")}
                    className="flex-1"
                    data-testid="button-type-gifts"
                  >
                    <Gift className="h-4 w-4 mr-2" />
                    Подарки
                  </Button>
                  <Button
                    variant={wishlistType === "scenarios" ? "default" : "outline"}
                    onClick={() => setWishlistType("scenarios")}
                    className="flex-1"
                    data-testid="button-type-scenarios"
                  >
                    <BookOpen className="h-4 w-4 mr-2" />
                    Сценарии
                  </Button>
                </div>

                {/* Folder tabs - Visibility categories */}
                <div className="border-b">
                  <div className="flex gap-1">
                    {[
                      { id: "public", label: "Видят все", icon: Eye },
                      { id: "favorites", label: "Избранные", icon: Star },
                      { id: "fulfilled", label: "Исполненные", icon: Check },
                    ].map(folder => (
                      <button
                        key={folder.id}
                        onClick={() => setWishlistFolder(folder.id)}
                        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                          wishlistFolder === folder.id 
                            ? "border-primary text-primary" 
                            : "border-transparent text-muted-foreground hover:text-foreground"
                        }`}
                        data-testid={`button-folder-${folder.id}`}
                      >
                        <folder.icon className="h-4 w-4" />
                        {folder.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Category filter tabs - only show for gifts */}
                {wishlistType === "gifts" && (
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "all", label: "Все" },
                      { id: "dress", label: "Одежда" },
                      { id: "flowers", label: "Цветы" },
                      { id: "restaurant", label: "Рестораны" },
                      { id: "activity", label: "Впечатления" },
                      { id: "transport", label: "Транспорт" },
                      { id: "card", label: "Подарки" },
                    ].map(filter => (
                      <Button
                        key={filter.id}
                        variant={wishlistFilter === filter.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setWishlistFilter(filter.id)}
                        className="rounded-full"
                        data-testid={`button-filter-${filter.id}`}
                      >
                        {filter.label}
                      </Button>
                    ))}
                  </div>
                )}

                {/* Folder description */}
                <p className="text-xs text-muted-foreground">
                  {wishlistFolder === "public" && "Эти желания видны всем, кто нашёл вас по уникальному коду"}
                  {wishlistFolder === "favorites" && "Эти желания видят только те, чьи коды вы добавили"}
                  {wishlistFolder === "fulfilled" && "Эти желания видны только вам"}
                </p>

                {wishlist.length === 0 ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <Star className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <p className="text-muted-foreground">Добавьте желания, чтобы партнёр знал, что вас порадует</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="columns-1 sm:columns-2 lg:columns-3 gap-4">
                    {wishlist
                      .filter(item => wishlistFilter === "all" || item.category === wishlistFilter)
                      .map(item => {
                        const randomHeight = 180 + Math.floor(Math.abs(item.id.charCodeAt(0) * 7) % 120);
                        return (
                          <div key={item.id} className="break-inside-avoid mb-4">
                            <Card className="group overflow-hidden border-0 bg-card/50 hover:bg-card transition-colors">
                              {/* Image placeholder with gradient */}
                              <div 
                                className="relative bg-gradient-to-br from-muted to-muted/50"
                                style={{ height: randomHeight }}
                              >
                                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
                                
                                {/* Delete button */}
                                <button
                                  onClick={() => deleteWishlistMutation.mutate(item.id)}
                                  className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center bg-background/80 text-foreground hover:bg-destructive hover:text-destructive-foreground transition-all"
                                  data-testid={`button-delete-wish-${item.id}`}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                              
                              <CardContent className="p-4">
                                <h3 className="font-medium text-sm mb-1">{item.title}</h3>
                                {item.description && (
                                  <p className="text-xs text-muted-foreground mb-2">{item.description}</p>
                                )}
                                
                                {/* Move to folder dropdown */}
                                <div className="mt-3 pt-3 border-t">
                                  <Select 
                                    value={item.isPublic ? "public" : "favorites"}
                                    onValueChange={(value) => {
                                      // TODO: Update item visibility via API
                                      toast({
                                        title: "Перемещено",
                                        description: value === "public" ? "Теперь видят все" : value === "favorites" ? "Теперь только избранные" : "Перемещено в исполненные"
                                      });
                                    }}
                                  >
                                    <SelectTrigger className="h-8 text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="public">
                                        <span className="flex items-center gap-2">
                                          <Eye className="h-3 w-3" />
                                          Видят все
                                        </span>
                                      </SelectItem>
                                      <SelectItem value="favorites">
                                        <span className="flex items-center gap-2">
                                          <Star className="h-3 w-3" />
                                          Избранные
                                        </span>
                                      </SelectItem>
                                      <SelectItem value="fulfilled">
                                        <span className="flex items-center gap-2">
                                          <Check className="h-3 w-3" />
                                          Исполненные
                                        </span>
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </CardContent>
                            </Card>
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            )}

            {activeTab === "sizing" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Размеры одежды</CardTitle>
                    <CardDescription>Для идеально подобранных подарков</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Размер одежды</Label>
                        <Select 
                          value={profile?.dressSize || ""} 
                          onValueChange={(v) => updateProfileMutation.mutate({ dressSize: v })}
                        >
                          <SelectTrigger data-testid="select-dress-size">
                            <SelectValue placeholder="Выберите" />
                          </SelectTrigger>
                          <SelectContent>
                            {["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"].map(size => (
                              <SelectItem key={size} value={size}>{size}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Размер обуви</Label>
                        <Select 
                          value={profile?.shoeSize || ""} 
                          onValueChange={(v) => updateProfileMutation.mutate({ shoeSize: v })}
                        >
                          <SelectTrigger data-testid="select-shoe-size">
                            <SelectValue placeholder="Выберите" />
                          </SelectTrigger>
                          <SelectContent>
                            {[33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45].map(size => (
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
                    <CardTitle className="font-cormorant">Обхваты</CardTitle>
                    <CardDescription>Для пошива и аксессуаров</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      <div className="space-y-2">
                        <Label>Рост (см)</Label>
                        <Input 
                          placeholder="170" 
                          value={profile?.height || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ height: e.target.value })}
                          data-testid="input-height"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Грудь (см)</Label>
                        <Input 
                          placeholder="90" 
                          value={profile?.chestSize || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ chestSize: e.target.value })}
                          data-testid="input-chest-size"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Талия (см)</Label>
                        <Input 
                          placeholder="70" 
                          value={profile?.waistSize || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ waistSize: e.target.value })}
                          data-testid="input-waist-size"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Бёдра (см)</Label>
                        <Input 
                          placeholder="95" 
                          value={profile?.hipSize || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ hipSize: e.target.value })}
                          data-testid="input-hip-size"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Запястье (см)</Label>
                        <Input 
                          placeholder="16" 
                          value={profile?.wristSize || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ wristSize: e.target.value })}
                          data-testid="input-wrist-size"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Предпочтения</CardTitle>
                    <CardDescription>Ваши личные предпочтения</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Аллергии</Label>
                      <Textarea 
                        placeholder="Укажите ваши аллергии..."
                        value={profile?.allergies || ""} 
                        onChange={(e) => updateProfileMutation.mutate({ allergies: e.target.value })}
                        data-testid="textarea-allergies"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Любимые цветы</Label>
                      <Input 
                        placeholder="Розы, пионы, тюльпаны..."
                        value={profile?.favoriteFlowers?.join(", ") || ""} 
                        onChange={(e) => updateProfileMutation.mutate({ 
                          favoriteFlowers: e.target.value.split(",").map(s => s.trim()).filter(Boolean)
                        })}
                        data-testid="input-favorite-flowers"
                      />
                      <p className="text-xs text-muted-foreground">Через запятую</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Предпочтения в цвете одежды</Label>
                      <Input 
                        placeholder="Чёрный, белый, бежевый..."
                        value={profile?.clothingColorPreferences?.join(", ") || ""} 
                        onChange={(e) => updateProfileMutation.mutate({ 
                          clothingColorPreferences: e.target.value.split(",").map(s => s.trim()).filter(Boolean)
                        })}
                        data-testid="input-clothing-colors"
                      />
                      <p className="text-xs text-muted-foreground">Через запятую</p>
                    </div>
                    <div className="space-y-2">
                      <Label>Предпочтения в металле</Label>
                      <Select 
                        value={profile?.metalPreference || ""} 
                        onValueChange={(v) => updateProfileMutation.mutate({ metalPreference: v as any })}
                      >
                        <SelectTrigger data-testid="select-metal-preference">
                          <SelectValue placeholder="Выберите" />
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
              </div>
            )}

            {activeTab === "address" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Домашний адрес</CardTitle>
                    <CardDescription>Для доставки сюрпризов домой</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Город</Label>
                        <Input 
                          placeholder="Москва" 
                          value={profile?.homeCity || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ homeCity: e.target.value })}
                          data-testid="input-home-city"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Улица</Label>
                        <Input 
                          placeholder="ул. Тверская" 
                          value={profile?.homeStreet || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ homeStreet: e.target.value })}
                          data-testid="input-home-street"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Дом</Label>
                        <Input 
                          placeholder="15" 
                          value={profile?.homeBuilding || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ homeBuilding: e.target.value })}
                          data-testid="input-home-building"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Этаж</Label>
                        <Input 
                          placeholder="5" 
                          value={profile?.homeFloor || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ homeFloor: e.target.value })}
                          data-testid="input-home-floor"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Квартира</Label>
                        <Input 
                          placeholder="42" 
                          value={profile?.homeApartment || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ homeApartment: e.target.value })}
                          data-testid="input-home-apartment"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Рабочий адрес</CardTitle>
                    <CardDescription>Для доставки в офис</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Город</Label>
                        <Input 
                          placeholder="Москва" 
                          value={profile?.workCity || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ workCity: e.target.value })}
                          data-testid="input-work-city"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Улица</Label>
                        <Input 
                          placeholder="Пресненская наб." 
                          value={profile?.workStreet || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ workStreet: e.target.value })}
                          data-testid="input-work-street"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Дом</Label>
                        <Input 
                          placeholder="12" 
                          value={profile?.workBuilding || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ workBuilding: e.target.value })}
                          data-testid="input-work-building"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Этаж</Label>
                        <Input 
                          placeholder="10" 
                          value={profile?.workFloor || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ workFloor: e.target.value })}
                          data-testid="input-work-floor"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Офис</Label>
                        <Input 
                          placeholder="1015" 
                          value={profile?.workApartment || ""} 
                          onChange={(e) => updateProfileMutation.mutate({ workApartment: e.target.value })}
                          data-testid="input-work-apartment"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {activeTab === "settings" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Конфиденциальность</CardTitle>
                    <CardDescription>Какие данные видит ваш партнёр</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Показывать имя</p>
                        <p className="text-sm text-muted-foreground">Партнёр увидит ваше имя</p>
                      </div>
                      <Switch 
                        checked={profile?.privacySettings?.showName ?? true}
                        onCheckedChange={(checked) => updateProfileMutation.mutate({ 
                          privacySettings: { ...profile?.privacySettings, showName: checked } as any
                        })}
                        data-testid="switch-show-name"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Показывать телефон</p>
                        <p className="text-sm text-muted-foreground">Партнёр увидит ваш номер телефона</p>
                      </div>
                      <Switch 
                        checked={profile?.privacySettings?.showPhone ?? false}
                        onCheckedChange={(checked) => updateProfileMutation.mutate({ 
                          privacySettings: { ...profile?.privacySettings, showPhone: checked } as any
                        })}
                        data-testid="switch-show-phone"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Показывать предпочтения</p>
                        <p className="text-sm text-muted-foreground">Партнёр увидит ваши предпочтения</p>
                      </div>
                      <Switch 
                        checked={profile?.privacySettings?.showPreferences ?? true}
                        onCheckedChange={(checked) => updateProfileMutation.mutate({ 
                          privacySettings: { ...profile?.privacySettings, showPreferences: checked } as any
                        })}
                        data-testid="switch-show-preferences"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">Показывать вишлист</p>
                        <p className="text-sm text-muted-foreground">Партнёр увидит ваши желания</p>
                      </div>
                      <Switch 
                        checked={profile?.privacySettings?.showWishlist ?? true}
                        onCheckedChange={(checked) => updateProfileMutation.mutate({ 
                          privacySettings: { ...profile?.privacySettings, showWishlist: checked } as any
                        })}
                        data-testid="switch-show-wishlist"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Управление подпиской</CardTitle>
                    <CardDescription>Настройки плана и платежей</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" className="w-full">
                      <CreditCard className="w-4 h-4 mr-2" />
                      Управление платежами
                    </Button>
                  </CardContent>
                </Card>

                <NotificationSettings />

                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Привязанные сервисы такси</CardTitle>
                    <CardDescription>Для безопасного возвращения домой</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4" />
                        <span>Яндекс Go</span>
                      </div>
                      <Switch 
                        checked={profile?.linkedTaxiServices?.includes("yandex") ?? false}
                        onCheckedChange={(checked) => {
                          const services = profile?.linkedTaxiServices || [];
                          const updated = checked 
                            ? [...services, "yandex"] 
                            : services.filter(s => s !== "yandex");
                          updateProfileMutation.mutate({ linkedTaxiServices: updated });
                        }}
                        data-testid="switch-yandex-taxi"
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Car className="w-4 h-4" />
                        <span>Ситимобил</span>
                      </div>
                      <Switch 
                        checked={profile?.linkedTaxiServices?.includes("citimobil") ?? false}
                        onCheckedChange={(checked) => {
                          const services = profile?.linkedTaxiServices || [];
                          const updated = checked 
                            ? [...services, "citimobil"] 
                            : services.filter(s => s !== "citimobil");
                          updateProfileMutation.mutate({ linkedTaxiServices: updated });
                        }}
                        data-testid="switch-citimobil-taxi"
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant flex items-center gap-2">
                      <Lock className="w-5 h-5" />
                      Чёрный список
                    </CardTitle>
                    <CardDescription>Заблокированные партнёры не смогут отправлять вам сюрпризы</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Код партнёра"
                        value={blacklistCode}
                        onChange={(e) => setBlacklistCode(e.target.value.toUpperCase())}
                        className="font-mono"
                        data-testid="input-blacklist-code"
                      />
                      <Button 
                        onClick={() => addToBlacklistMutation.mutate({ partnerCode: blacklistCode })}
                        disabled={!blacklistCode || addToBlacklistMutation.isPending}
                        className="bg-[#C4A484]"
                        data-testid="button-add-blacklist"
                      >
                        Добавить
                      </Button>
                    </div>
                    {blacklist.length > 0 && (
                      <div className="space-y-2">
                        {blacklist.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-2 p-2 bg-muted/50 rounded-md">
                            <div>
                              <code className="font-mono text-sm">{item.blockedPartnerCode}</code>
                              {item.reason && (
                                <p className="text-xs text-muted-foreground">{item.reason}</p>
                              )}
                            </div>
                            <Button 
                              size="icon" 
                              variant="ghost"
                              onClick={() => removeFromBlacklistMutation.mutate(item.id)}
                              data-testid={`button-remove-blacklist-${item.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                    {blacklist.length === 0 && (
                      <p className="text-sm text-muted-foreground text-center py-2">
                        Чёрный список пуст
                      </p>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-red-500" />
                      SOS Такси
                    </CardTitle>
                    <CardDescription>Экстренный вызов такси в случае необходимости</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      variant="destructive"
                      className="w-full"
                      onClick={() => sosTaxiMutation.mutate()}
                      disabled={sosTaxiMutation.isPending}
                      data-testid="button-sos-taxi"
                    >
                      <ShieldAlert className="w-4 h-4 mr-2" />
                      {sosTaxiMutation.isPending ? "Отправка..." : "Вызвать такси срочно"}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center mt-2">
                      Такси будет вызвано на ваш домашний адрес
                    </p>
                  </CardContent>
                </Card>

                <div className="space-y-2">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => setLocation("/api/logout")}
                    data-testid="button-logout-settings"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Выйти из аккаунта
                  </Button>
                  <Button 
                    variant="destructive" 
                    className="w-full"
                    data-testid="button-delete-account"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Удалить аккаунт
                  </Button>
                </div>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Написать отзыв</CardTitle>
                    <CardDescription>Поделитесь впечатлениями о завершённых сюрпризах</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {sessions.filter(s => s.status === "completed" && !reviews.some(r => r.sessionId === s.id)).length === 0 ? (
                      <p className="text-muted-foreground text-center py-4">
                        Нет завершённых сюрпризов без отзыва
                      </p>
                    ) : (
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label>Выберите сюрприз</Label>
                          <Select 
                            value={reviewingSessionId || ""} 
                            onValueChange={setReviewingSessionId}
                          >
                            <SelectTrigger data-testid="select-review-session">
                              <SelectValue placeholder="Выберите сюрприз для отзыва" />
                            </SelectTrigger>
                            <SelectContent>
                              {sessions
                                .filter(s => s.status === "completed" && !reviews.some(r => r.sessionId === s.id))
                                .map(session => (
                                  <SelectItem key={session.id} value={session.id}>
                                    {session.scheduledDate 
                                      ? new Date(session.scheduledDate).toLocaleDateString("ru") 
                                      : "Сюрприз"} - {session.id.slice(0, 8)}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        {reviewingSessionId && (
                          <>
                            <div className="space-y-2">
                              <Label>Оценка</Label>
                              <div className="flex gap-2">
                                {[1, 2, 3, 4, 5].map((rating) => (
                                  <Button
                                    key={rating}
                                    size="icon"
                                    variant={reviewRating >= rating ? "default" : "outline"}
                                    onClick={() => setReviewRating(rating)}
                                    className={reviewRating >= rating ? "bg-[#C4A484]" : ""}
                                    data-testid={`button-rating-${rating}`}
                                  >
                                    <Star className={`w-4 h-4 ${reviewRating >= rating ? "fill-current" : ""}`} />
                                  </Button>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label>Заголовок (необязательно)</Label>
                              <Input 
                                placeholder="Кратко о впечатлении..."
                                value={reviewTitle}
                                onChange={(e) => setReviewTitle(e.target.value)}
                                data-testid="input-review-title"
                              />
                            </div>
                            <div className="space-y-2">
                              <Label>Отзыв (необязательно)</Label>
                              <Textarea 
                                placeholder="Расскажите подробнее о вашем впечатлении..."
                                value={reviewBody}
                                onChange={(e) => setReviewBody(e.target.value)}
                                data-testid="textarea-review-body"
                              />
                            </div>
                            <Button 
                              className="w-full bg-[#B03060]"
                              onClick={() => submitReviewMutation.mutate({
                                sessionId: reviewingSessionId,
                                rating: reviewRating,
                                title: reviewTitle || undefined,
                                body: reviewBody || undefined,
                              })}
                              disabled={submitReviewMutation.isPending}
                              data-testid="button-submit-review"
                            >
                              {submitReviewMutation.isPending ? "Отправка..." : "Отправить отзыв"}
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="font-cormorant">Мои отзывы</CardTitle>
                    <CardDescription>История ваших отзывов</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {reviews.length === 0 ? (
                      <div className="text-center py-8">
                        <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-muted-foreground">Вы ещё не оставляли отзывов</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {reviews.map((review) => (
                          <div key={review.id} className="p-4 bg-muted/50 rounded-md space-y-2">
                            <div className="flex items-center gap-2">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star 
                                  key={i} 
                                  className={`w-4 h-4 ${i < review.rating ? "text-[#C4A484] fill-current" : "text-muted-foreground"}`} 
                                />
                              ))}
                              <span className="text-sm text-muted-foreground ml-2">
                                {new Date(review.createdAt).toLocaleDateString("ru")}
                              </span>
                            </div>
                            {review.title && (
                              <p className="font-medium">{review.title}</p>
                            )}
                            {review.body && (
                              <p className="text-sm text-muted-foreground">{review.body}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Владения Tab - Full Admin Panel */}
            {activeTab === "domain" && (
              <div className="space-y-6">
                {/* Header row like wishlist */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <p className="text-muted-foreground">Управление платформой и контентом</p>
                  {adminStats.pendingTickets > 0 && (
                    <Badge className="bg-red-500 text-white">
                      {adminStats.pendingTickets} открытых тикетов
                    </Badge>
                  )}
                </div>

                {/* Main section toggles like wishlist */}
                <div className="flex gap-2">
                  <Button
                    variant={["overview", "users", "orders", "support"].includes(adminSection) ? "default" : "outline"}
                    onClick={() => setAdminSection("overview")}
                    className="flex-1"
                    data-testid="admin-section-operations"
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    Операции
                  </Button>
                  <Button
                    variant={["scenarios", "boxes", "partners", "products", "stories"].includes(adminSection) ? "default" : "outline"}
                    onClick={() => setAdminSection("scenarios")}
                    className="flex-1"
                    data-testid="admin-section-content"
                  >
                    <BookOpen className="h-4 w-4 mr-2" />
                    Контент
                  </Button>
                </div>

                {/* Sub-navigation tabs with underline style */}
                <div className="border-b">
                  <div className="flex gap-1 flex-wrap">
                    {["overview", "users", "orders", "support"].includes(adminSection) ? (
                      <>
                        {[
                          { id: "overview", label: "Обзор", icon: Eye },
                          { id: "users", label: "Пользователи", icon: User },
                          { id: "orders", label: "Заказы", icon: Gift },
                          { id: "support", label: "Поддержка", icon: MessageSquare },
                        ].map(tab => (
                          <button
                            key={tab.id}
                            onClick={() => setAdminSection(tab.id as typeof adminSection)}
                            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                              adminSection === tab.id 
                                ? "border-primary text-primary" 
                                : "border-transparent text-muted-foreground hover:text-foreground"
                            }`}
                            data-testid={`admin-tab-${tab.id}`}
                          >
                            <tab.icon className="h-4 w-4" />
                            {tab.label}
                          </button>
                        ))}
                      </>
                    ) : (
                      <>
                        {[
                          { id: "scenarios", label: "Сценарии", icon: BookOpen },
                          { id: "boxes", label: "Боксы", icon: Gift },
                          { id: "partners", label: "Партнёры", icon: Handshake },
                          { id: "products", label: "Товары", icon: Package },
                          { id: "stories", label: "Истории", icon: Star },
                        ].map(tab => (
                          <button
                            key={tab.id}
                            onClick={() => setAdminSection(tab.id as typeof adminSection)}
                            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                              adminSection === tab.id 
                                ? "border-primary text-primary" 
                                : "border-transparent text-muted-foreground hover:text-foreground"
                            }`}
                            data-testid={`admin-tab-${tab.id}`}
                          >
                            <tab.icon className="h-4 w-4" />
                            {tab.label}
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                </div>

                {/* Category pills for users section */}
                {adminSection === "users" && (
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "all", label: "Все" },
                      { id: "patron", label: "Мужчины" },
                      { id: "recipient", label: "Женщины" },
                    ].map(filter => (
                      <Button
                        key={filter.id}
                        variant={adminUserFilter === filter.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setAdminUserFilter(filter.id as typeof adminUserFilter)}
                        className="rounded-full"
                        data-testid={`admin-filter-${filter.id}`}
                      >
                        {filter.label}
                      </Button>
                    ))}
                  </div>
                )}

                {/* Category pills for orders section */}
                {adminSection === "orders" && (
                  <div className="flex flex-wrap gap-2">
                    {[
                      { id: "all", label: "Все" },
                      { id: "paid", label: "Оплачены" },
                      { id: "preparing", label: "Готовятся" },
                      { id: "delivered", label: "Доставка" },
                      { id: "completed", label: "Завершены" },
                    ].map(filter => (
                      <Button
                        key={filter.id}
                        variant={adminOrderFilter === filter.id ? "default" : "outline"}
                        size="sm"
                        onClick={() => setAdminOrderFilter(filter.id)}
                        className="rounded-full"
                        data-testid={`admin-order-filter-${filter.id}`}
                      >
                        {filter.label}
                      </Button>
                    ))}
                  </div>
                )}

                {/* Section description */}
                <p className="text-xs text-muted-foreground">
                  {adminSection === "overview" && "Общая статистика и последние события платформы"}
                  {adminSection === "users" && "Управление пользователями и их правами"}
                  {adminSection === "orders" && "Просмотр и управление заказами"}
                  {adminSection === "support" && "Обращения пользователей в службу поддержки"}
                  {adminSection === "boxes" && "Готовые решения - боксы для клиентов"}
                  {adminSection === "partners" && "Компании-партнёры платформы"}
                  {adminSection === "products" && "Товары и услуги партнёров"}
                  {adminSection === "scenarios" && "Управление сценариями и категориями"}
                  {adminSection === "stories" && "Опубликованные истории пользователей"}
                </p>

                {/* Overview Section */}
                {adminSection === "overview" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <Card>
                        <CardContent className="pt-6">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm text-muted-foreground">Пользователи</p>
                              <p className="text-3xl font-bold">{adminStats.totalUsers}</p>
                            </div>
                            <User className="w-10 h-10 text-primary/30" />
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm text-muted-foreground">Активные заказы</p>
                              <p className="text-3xl font-bold">{adminStats.activeOrders}</p>
                            </div>
                            <Gift className="w-10 h-10 text-primary/30" />
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm text-muted-foreground">Тикеты</p>
                              <p className="text-3xl font-bold">{adminStats.pendingTickets}</p>
                            </div>
                            <MessageSquare className="w-10 h-10 text-primary/30" />
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="pt-6">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <p className="text-sm text-muted-foreground">Выручка</p>
                              <p className="text-2xl font-bold">{adminStats.revenue.toLocaleString()} ₽</p>
                            </div>
                            <Star className="w-10 h-10 text-yellow-500/30" />
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <Card>
                      <CardHeader>
                        <CardTitle>Последние заказы</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {allOrders.slice(0, 5).map((order) => (
                            <div key={order.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                              <div>
                                <p className="text-sm font-medium">Заказ #{order.id.slice(-6)}</p>
                                <p className="text-xs text-muted-foreground">
                                  {order.createdAt && new Date(order.createdAt).toLocaleDateString("ru-RU")}
                                </p>
                              </div>
                              {getStatusBadge(order.status)}
                            </div>
                          ))}
                          {allOrders.length === 0 && (
                            <p className="text-center text-muted-foreground py-4">Нет заказов</p>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Users Section */}
                {adminSection === "users" && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-3">
                        <Input
                          placeholder="Поиск по имени, email, телефону..."
                          value={adminSearchQuery}
                          onChange={(e) => setAdminSearchQuery(e.target.value)}
                          className="max-w-xs"
                          data-testid="input-admin-search-users"
                        />
                        <Select value={adminUserFilter} onValueChange={(v) => setAdminUserFilter(v as typeof adminUserFilter)}>
                          <SelectTrigger className="w-40">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">Все</SelectItem>
                            <SelectItem value="patron">Мужчины</SelectItem>
                            <SelectItem value="recipient">Женщины</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button
                        onClick={() => setShowAddUserModal(true)}
                        className="bg-[#C4A484]"
                        data-testid="button-add-user"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Добавить пользователя
                      </Button>
                    </div>

                    <Card>
                      <CardContent className="pt-6">
                        <ScrollArea className="h-[400px]">
                          <div className="space-y-2">
                            {filteredAdminUsers.map((u) => (
                              <div key={u.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                                <div className="flex items-center gap-3">
                                  <Avatar className="h-10 w-10">
                                    <AvatarImage src={u.avatarUrl || ""} />
                                    <AvatarFallback>{u.firstName?.[0] || "?"}</AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="font-medium">{u.firstName} {u.lastName}</p>
                                    <p className="text-xs text-muted-foreground">{u.email}</p>
                                    <p className="text-xs text-muted-foreground">{u.phone}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant={u.gender === "male" ? "default" : "secondary"}>
                                    {u.gender === "male" ? "Патрон" : "Получатель"}
                                  </Badge>
                                  {u.isAdmin && <Badge className="bg-yellow-500">Админ</Badge>}
                                  <Switch
                                    checked={u.isAdmin || false}
                                    onCheckedChange={(checked) => toggleAdminMutation.mutate({ targetUserId: u.userId, makeAdmin: checked })}
                                    disabled={u.userId === userProfile?.userId}
                                    data-testid={`switch-admin-${u.id}`}
                                  />
                                </div>
                              </div>
                            ))}
                            {filteredAdminUsers.length === 0 && (
                              <p className="text-center text-muted-foreground py-8">Пользователи не найдены</p>
                            )}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Orders Section */}
                {adminSection === "orders" && (
                  <div className="space-y-4">
                    <Select value={adminOrderFilter} onValueChange={setAdminOrderFilter}>
                      <SelectTrigger className="w-48">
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

                    <Card>
                      <CardContent className="pt-6">
                        <ScrollArea className="h-[400px]">
                          <div className="space-y-2">
                            {filteredAdminOrders.map((order) => (
                              <div key={order.id} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                                <div>
                                  <p className="font-medium">Заказ #{order.id.slice(-6)}</p>
                                  <p className="text-sm text-muted-foreground">
                                    Создан: {order.createdAt && new Date(order.createdAt).toLocaleDateString("ru-RU")}
                                  </p>
                                  <p className="text-sm font-medium">{order.total || "0"} ₽</p>
                                </div>
                                <div className="flex items-center gap-3">
                                  {getStatusBadge(order.status)}
                                  <Select
                                    value={order.status}
                                    onValueChange={(status) => updateOrderStatusMutation.mutate({ orderId: order.id, status })}
                                  >
                                    <SelectTrigger className="w-40">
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
                            ))}
                            {filteredAdminOrders.length === 0 && (
                              <p className="text-center text-muted-foreground py-8">Заказы не найдены</p>
                            )}
                          </div>
                        </ScrollArea>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Boxes Section - Masonry Layout */}
                {adminSection === "boxes" && (
                  <div className="space-y-4">
                    <div className="flex justify-end">
                      <Button
                        onClick={() => setShowAddBoxModal(true)}
                        className="bg-[#C4A484]"
                        size="sm"
                        data-testid="button-add-box"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Добавить бокс
                      </Button>
                    </div>
                    {allBoxes.length === 0 ? (
                      <Card>
                        <CardContent className="py-12">
                          <p className="text-center text-muted-foreground">Боксы не найдены</p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="columns-2 md:columns-3 lg:columns-4 gap-3">
                        {allBoxes.map((box, index) => {
                          const heights = ["h-40", "h-48", "h-44", "h-36", "h-52"];
                          const heightClass = heights[index % heights.length];
                          return (
                            <div
                              key={box.id}
                              className="break-inside-avoid mb-3 group cursor-pointer"
                            >
                              {/* Image area */}
                              <div className={`relative ${heightClass} rounded-lg overflow-hidden bg-gradient-to-br from-[#C4A484]/40 via-[#8B7355]/50 to-[#6B5B4F]/60`}>
                                {/* Status badges */}
                                <div className="absolute top-2 right-2 flex gap-1">
                                  {!box.isActive && (
                                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Скрыт</Badge>
                                  )}
                                </div>
                                
                                {/* Hover overlay with actions */}
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                  <Button
                                    size="icon"
                                    variant="secondary"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      setEditingBox(box);
                                      setNewBoxName(box.name);
                                      setNewBoxDescription(box.description || "");
                                      setNewBoxPrice(box.basePrice || "");
                                      setNewBoxIncludedItems(box.includedItems?.join("\n") || "");
                                      setNewBoxSizes(box.availableSizes || []);
                                      setNewBoxShoeSizes(box.availableShoeSizes || []);
                                      setShowEditBoxModal(true);
                                    }}
                                    data-testid={`button-edit-box-${box.id}`}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant={box.isActive ? "secondary" : "default"}
                                    className="h-8 w-8"
                                    onClick={() => updateBoxMutation.mutate({
                                      id: box.id,
                                      data: { isActive: !box.isActive }
                                    })}
                                    data-testid={`toggle-box-${box.id}`}
                                  >
                                    {box.isActive ? <EyeOff className="w-4 h-4" /> : <Check className="w-4 h-4" />}
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="destructive"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      if (confirm("Удалить бокс?")) {
                                        deleteBoxMutation.mutate(box.id);
                                      }
                                    }}
                                    data-testid={`button-delete-box-${box.id}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                              
                              {/* Text content below */}
                              <div className="pt-2 pb-1">
                                <h4 className="font-medium text-sm leading-tight line-clamp-2 text-foreground">{box.name}</h4>
                                {box.description && (
                                  <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{box.description}</p>
                                )}
                                <p className="text-sm font-medium text-[#C4A484] mt-1">
                                  {box.basePrice ? Number(box.basePrice).toLocaleString() : 0} ₽
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Partners Section - Masonry Layout */}
                {adminSection === "partners" && (
                  <div className="space-y-4">
                    <div className="flex justify-end">
                      <Button
                        onClick={() => setShowAddPartnerModal(true)}
                        className="bg-[#C4A484]"
                        size="sm"
                        data-testid="button-add-partner"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Добавить партнёра
                      </Button>
                    </div>
                    {allPartners.length === 0 ? (
                      <Card>
                        <CardContent className="py-12">
                          <p className="text-center text-muted-foreground">Партнёры не найдены</p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="columns-2 md:columns-3 lg:columns-4 gap-3">
                        {allPartners.map((partner, index) => {
                          const heights = ["h-36", "h-40", "h-32", "h-44", "h-38"];
                          const heightClass = heights[index % heights.length];
                          return (
                            <div
                              key={partner.id}
                              className="break-inside-avoid mb-3 group cursor-pointer"
                            >
                              {/* Logo area */}
                              <div className={`relative ${heightClass} rounded-lg overflow-hidden bg-white border flex items-center justify-center`}>
                                {partner.logoUrl ? (
                                  <img 
                                    src={partner.logoUrl} 
                                    alt={partner.name} 
                                    className="max-w-[80%] max-h-[80%] object-contain"
                                  />
                                ) : (
                                  <div className="text-2xl font-serif text-muted-foreground">
                                    {partner.name.charAt(0)}
                                  </div>
                                )}
                                
                                {/* Status badges */}
                                <div className="absolute top-2 right-2 flex gap-1">
                                  {!partner.isActive && (
                                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Скрыт</Badge>
                                  )}
                                </div>
                                
                                {/* Hover overlay with actions */}
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                  <Button
                                    size="icon"
                                    variant="secondary"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      setEditingPartner(partner);
                                      setNewPartnerName(partner.name);
                                      setNewPartnerDescription(partner.description || "");
                                      setNewPartnerLogoUrl(partner.logoUrl || "");
                                      setNewPartnerWebsiteUrl(partner.websiteUrl || "");
                                      setNewPartnerCategory(partner.category || "");
                                      setShowEditPartnerModal(true);
                                    }}
                                    data-testid={`button-edit-partner-${partner.id}`}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="destructive"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      if (confirm("Удалить партнёра?")) {
                                        deletePartnerMutation.mutate(partner.id);
                                      }
                                    }}
                                    data-testid={`button-delete-partner-${partner.id}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                              
                              {/* Text content below */}
                              <div className="pt-2 pb-1">
                                <h4 className="font-medium text-sm leading-tight line-clamp-1 text-foreground">{partner.name}</h4>
                                {partner.category && (
                                  <p className="text-[11px] text-muted-foreground mt-0.5">{partner.category}</p>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Products Section - Masonry Layout */}
                {adminSection === "products" && (
                  <div className="space-y-4">
                    <div className="flex justify-end">
                      <Button
                        onClick={() => setShowAddProductModal(true)}
                        className="bg-[#C4A484]"
                        size="sm"
                        data-testid="button-add-product"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Добавить товар
                      </Button>
                    </div>
                    {allProducts.length === 0 ? (
                      <Card>
                        <CardContent className="py-12">
                          <p className="text-center text-muted-foreground">Товары не найдены</p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="columns-2 md:columns-3 lg:columns-4 gap-3">
                        {allProducts.map((product, index) => {
                          const heights = ["h-48", "h-56", "h-52", "h-44", "h-60"];
                          const heightClass = heights[index % heights.length];
                          return (
                            <div
                              key={product.id}
                              className="break-inside-avoid mb-3 group cursor-pointer"
                            >
                              {/* Image area */}
                              <div className={`relative ${heightClass} rounded-lg overflow-hidden`}>
                                {product.imageUrl ? (
                                  <img 
                                    src={product.imageUrl} 
                                    alt={product.name} 
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-[#C4A484]/30 via-[#8B7355]/40 to-[#6B5B4F]/50" />
                                )}
                                
                                {/* Status badges */}
                                <div className="absolute top-2 right-2 flex gap-1">
                                  {!product.isActive && (
                                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Скрыт</Badge>
                                  )}
                                </div>
                                
                                {/* Hover overlay with actions */}
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                  <Button
                                    size="icon"
                                    variant="secondary"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      setEditingProduct(product);
                                      setNewProductName(product.name);
                                      setNewProductDescription(product.description || "");
                                      setNewProductPrice(product.price || "");
                                      setNewProductCategory(product.category || "dress");
                                      setNewProductPartnerId(product.partnerId || "");
                                      setShowEditProductModal(true);
                                    }}
                                    data-testid={`button-edit-product-${product.id}`}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="destructive"
                                    className="h-8 w-8"
                                    onClick={() => {
                                      if (confirm("Удалить товар?")) {
                                        deleteProductMutation.mutate(product.id);
                                      }
                                    }}
                                    data-testid={`button-delete-product-${product.id}`}
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                              
                              {/* Text content below */}
                              <div className="pt-2 pb-1">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1 min-w-0">
                                    <h4 className="font-medium text-sm leading-tight line-clamp-2 text-foreground">{product.name}</h4>
                                    {product.partnerName && (
                                      <p className="text-[11px] text-muted-foreground mt-0.5">{product.partnerName}</p>
                                    )}
                                    <p className="text-sm font-medium text-[#C4A484] mt-1">
                                      {parseFloat(product.price || "0").toLocaleString("ru-RU")} ₽
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Scenarios Section */}
                {adminSection === "scenarios" && (
                  <div className="space-y-4">
                    {/* Category filter pills */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant={adminScenarioCategoryFilter === "all" ? "default" : "outline"}
                          size="sm"
                          onClick={() => setAdminScenarioCategoryFilter("all")}
                          className="rounded-full"
                          data-testid="scenario-filter-all"
                        >
                          Все
                        </Button>
                        {scenarioCategories.map((cat) => (
                          <Button
                            key={cat.id}
                            variant={adminScenarioCategoryFilter === cat.id ? "default" : "outline"}
                            size="sm"
                            onClick={() => setAdminScenarioCategoryFilter(cat.id)}
                            className="rounded-full"
                            data-testid={`scenario-filter-${cat.slug}`}
                          >
                            {cat.name}
                          </Button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setShowAddCategoryModal(true)}
                          data-testid="button-add-category"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Категория
                        </Button>
                        <Button
                          onClick={() => setShowAddScenarioModal(true)}
                          className="bg-[#C4A484]"
                          size="sm"
                          data-testid="button-add-scenario"
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Сценарий
                        </Button>
                      </div>
                    </div>

                    {/* Categories management */}
                    {scenarioCategories.length > 0 && (
                      <Card>
                        <CardHeader className="py-3">
                          <CardTitle className="text-sm">Управление категориями</CardTitle>
                        </CardHeader>
                        <CardContent className="py-2">
                          <div className="flex flex-wrap gap-2">
                            {scenarioCategories.map((cat) => (
                              <div key={cat.id} className="flex items-center gap-1 bg-muted/50 rounded-full px-3 py-1">
                                <span className="text-sm">{cat.name}</span>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-5 w-5"
                                  onClick={() => deleteCategoryMutation.mutate(cat.id)}
                                  data-testid={`delete-category-${cat.id}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {/* Scenarios grid - masonry style like main page */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-semibold">Сценарии ({filteredScenarios.length})</h3>
                      </div>
                      
                      {filteredScenarios.length === 0 ? (
                        <Card>
                          <CardContent className="py-8">
                            <p className="text-center text-muted-foreground">Сценарии не найдены</p>
                          </CardContent>
                        </Card>
                      ) : (
                        <div className="columns-2 md:columns-3 lg:columns-4 gap-4 space-y-4">
                          {filteredScenarios.map((scenario, index) => {
                            const gradients = [
                              "bg-amber-600",
                              "bg-cyan-700",
                              "bg-violet-700",
                              "bg-slate-600",
                              "bg-rose-600",
                              "bg-emerald-700",
                              "bg-red-700",
                              "bg-sky-700",
                              "bg-stone-600",
                            ];
                            const gradient = gradients[index % gradients.length];
                            const categoryName = scenarioCategories.find(c => c.id === scenario.categoryId)?.name;
                            const hasImage = !!scenario.imageUrl;
                            const heights = ["h-32", "h-40", "h-48", "h-36", "h-44"];
                            const imageHeight = heights[index % heights.length];
                            
                            return (
                              <div 
                                key={scenario.id} 
                                className="break-inside-avoid mb-4 group cursor-pointer"
                              >
                                {/* Image area */}
                                <div className={`relative ${imageHeight} rounded-lg overflow-hidden ${!hasImage ? gradient : ''}`}>
                                  {hasImage ? (
                                    <img 
                                      src={scenario.imageUrl!} 
                                      alt={scenario.name} 
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                      <ImageIcon className="w-8 h-8 text-white/30" />
                                    </div>
                                  )}
                                  
                                  {/* Status badges on image */}
                                  <div className="absolute top-2 right-2 flex gap-1">
                                    {scenario.isTemporarilyUnavailable && (
                                      <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Off</Badge>
                                    )}
                                    {!scenario.isActive && (
                                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Скрыт</Badge>
                                    )}
                                  </div>
                                  
                                  {/* Hover overlay with actions */}
                                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                    <Button
                                      size="icon"
                                      variant="secondary"
                                      className="h-8 w-8"
                                      onClick={() => {
                                        setEditingScenario(scenario);
                                        setNewScenarioName(scenario.name);
                                        setNewScenarioDescription(scenario.description || "");
                                        setNewScenarioMinPrice(scenario.minPrice || "");
                                        setNewScenarioMaxPrice(scenario.maxPrice || "");
                                        setNewScenarioCategoryId(scenario.categoryId || "");
                                        setNewScenarioImageUrl(scenario.imageUrl || "");
                                        setNewScenarioIncludedOptions(scenario.includedOptions?.join(", ") || "");
                                        setShowEditScenarioModal(true);
                                      }}
                                      data-testid={`edit-scenario-${scenario.id}`}
                                    >
                                      <Edit className="w-4 h-4" />
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant={scenario.isTemporarilyUnavailable ? "default" : "secondary"}
                                      className="h-8 w-8"
                                      onClick={() => updateScenarioMutation.mutate({
                                        id: scenario.id,
                                        data: { isTemporarilyUnavailable: !scenario.isTemporarilyUnavailable }
                                      })}
                                      data-testid={`toggle-availability-${scenario.id}`}
                                    >
                                      {scenario.isTemporarilyUnavailable ? <Check className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                                    </Button>
                                    <Button
                                      size="icon"
                                      variant="destructive"
                                      className="h-8 w-8"
                                      onClick={() => {
                                        if (confirm("Удалить сценарий?")) {
                                          deleteScenarioMutation.mutate(scenario.id);
                                        }
                                      }}
                                      data-testid={`delete-scenario-${scenario.id}`}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                                
                                {/* Text content below image - like product cards */}
                                <div className="pt-2 pb-1">
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                      <h4 className="font-medium text-sm leading-tight line-clamp-2 text-foreground">{scenario.name}</h4>
                                      {categoryName && (
                                        <p className="text-[11px] text-muted-foreground mt-0.5">{categoryName}</p>
                                      )}
                                      <p className="text-sm font-medium text-[#9B4B6C] mt-1">
                                        {parseFloat(scenario.minPrice || "0").toLocaleString("ru-RU")} ₽
                                      </p>
                                    </div>
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-6 w-6 shrink-0"
                                      onClick={() => {
                                        setEditingScenario(scenario);
                                        setNewScenarioName(scenario.name);
                                        setNewScenarioDescription(scenario.description || "");
                                        setNewScenarioMinPrice(scenario.minPrice || "");
                                        setNewScenarioMaxPrice(scenario.maxPrice || "");
                                        setNewScenarioCategoryId(scenario.categoryId || "");
                                        setNewScenarioImageUrl(scenario.imageUrl || "");
                                        setNewScenarioIncludedOptions(scenario.includedOptions?.join(", ") || "");
                                        setShowEditScenarioModal(true);
                                      }}
                                      data-testid={`quick-edit-scenario-${scenario.id}`}
                                    >
                                      <Plus className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Stories Section */}
                {adminSection === "stories" && (
                  <div className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle>Опубликованные истории</CardTitle>
                        <CardDescription>Истории пользователей</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {allStories.length === 0 ? (
                          <p className="text-center text-muted-foreground py-8">Истории не найдены</p>
                        ) : (
                          <div className="grid gap-4">
                            {allStories.map((story) => (
                              <div key={story.id} className="p-4 bg-muted/50 rounded-lg">
                                <div className="flex justify-between items-start gap-2 mb-2">
                                  <p className="font-medium">{story.title}</p>
                                  <Badge variant={story.isActive ? "default" : "secondary"}>
                                    {story.isActive ? "Опубликовано" : "Черновик"}
                                  </Badge>
                                </div>
                                <p className="text-sm text-muted-foreground line-clamp-2">{story.excerpt}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* Support Section */}
                {adminSection === "support" && (
                  <div className="space-y-4">
                    <Card>
                      <CardHeader>
                        <CardTitle>Тикеты поддержки</CardTitle>
                        <CardDescription>Обращения пользователей</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {supportTickets.length === 0 ? (
                          <p className="text-center text-muted-foreground py-8">Тикеты не найдены</p>
                        ) : (
                          <ScrollArea className="h-[400px]">
                            <div className="space-y-3">
                              {supportTickets.map((ticket) => (
                                <div key={ticket.id} className="p-4 bg-muted/50 rounded-lg">
                                  <div className="flex justify-between items-start gap-2 mb-2">
                                    <p className="font-medium">{ticket.subject}</p>
                                    <Badge variant={ticket.status === "open" ? "destructive" : "secondary"}>
                                      {ticket.status === "open" ? "Открыт" : "Закрыт"}
                                    </Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground">Приоритет: {ticket.priority || "normal"}</p>
                                  <p className="text-xs text-muted-foreground mt-2">
                                    {ticket.createdAt && new Date(ticket.createdAt).toLocaleDateString("ru-RU")}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}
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
              id="notification-consent" 
              checked={notificationConsent}
              onCheckedChange={(checked) => setNotificationConsent(checked === true)}
              data-testid="checkbox-notification-consent"
            />
            <label 
              htmlFor="notification-consent" 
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

      {/* Add User Modal (Admin) */}
      <Dialog open={showAddUserModal} onOpenChange={setShowAddUserModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добавить пользователя</DialogTitle>
            <DialogDescription>Создание нового пользователя системы</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-user-first-name">Имя</Label>
                <Input
                  id="new-user-first-name"
                  value={newUserFirstName}
                  onChange={(e) => setNewUserFirstName(e.target.value)}
                  placeholder="Имя"
                  data-testid="input-new-user-first-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-user-last-name">Фамилия</Label>
                <Input
                  id="new-user-last-name"
                  value={newUserLastName}
                  onChange={(e) => setNewUserLastName(e.target.value)}
                  placeholder="Фамилия"
                  data-testid="input-new-user-last-name"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-user-email">Email *</Label>
              <Input
                id="new-user-email"
                type="email"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                placeholder="user@example.com"
                required
                data-testid="input-new-user-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-user-phone">Телефон *</Label>
              <Input
                id="new-user-phone"
                value={newUserPhone}
                onChange={(e) => setNewUserPhone(e.target.value)}
                placeholder="+7 (XXX) XXX-XX-XX"
                required
                data-testid="input-new-user-phone"
              />
            </div>
            <div className="space-y-2">
              <Label>Пол</Label>
              <Select value={newUserGender} onValueChange={(v) => setNewUserGender(v as "male" | "female")}>
                <SelectTrigger data-testid="select-new-user-gender">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="female">Женщина (Получатель)</SelectItem>
                  <SelectItem value="male">Мужчина (Патрон)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-user-birth-date">Дата рождения</Label>
              <Input
                id="new-user-birth-date"
                type="date"
                value={newUserBirthDate}
                onChange={(e) => setNewUserBirthDate(e.target.value)}
                data-testid="input-new-user-birth-date"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddUserModal(false)} data-testid="button-cancel-add-user">
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!newUserEmail || !newUserPhone) {
                  toast({ title: "Ошибка", description: "Email и телефон обязательны", variant: "destructive" });
                  return;
                }
                createUserMutation.mutate({
                  email: newUserEmail,
                  phone: newUserPhone,
                  firstName: newUserFirstName || undefined,
                  lastName: newUserLastName || undefined,
                  gender: newUserGender,
                  birthDate: newUserBirthDate || undefined,
                });
              }}
              disabled={createUserMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-add-user"
            >
              {createUserMutation.isPending ? "Создание..." : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Scenario Modal */}
      <Dialog open={showAddScenarioModal} onOpenChange={setShowAddScenarioModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добавить сценарий</DialogTitle>
            <DialogDescription>Создание нового сценария свидания</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="scenario-name">Название *</Label>
              <Input
                id="scenario-name"
                value={newScenarioName}
                onChange={(e) => setNewScenarioName(e.target.value)}
                placeholder="Название сценария"
                data-testid="input-scenario-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scenario-description">Описание</Label>
              <Textarea
                id="scenario-description"
                value={newScenarioDescription}
                onChange={(e) => setNewScenarioDescription(e.target.value)}
                placeholder="Описание сценария"
                data-testid="input-scenario-description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="scenario-min-price">Мин. цена (₽)</Label>
                <Input
                  id="scenario-min-price"
                  type="number"
                  value={newScenarioMinPrice}
                  onChange={(e) => setNewScenarioMinPrice(e.target.value)}
                  placeholder="4900"
                  data-testid="input-scenario-min-price"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scenario-max-price">Макс. цена (₽)</Label>
                <Input
                  id="scenario-max-price"
                  type="number"
                  value={newScenarioMaxPrice}
                  onChange={(e) => setNewScenarioMaxPrice(e.target.value)}
                  placeholder="15000"
                  data-testid="input-scenario-max-price"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Категория</Label>
              <Select value={newScenarioCategoryId} onValueChange={setNewScenarioCategoryId}>
                <SelectTrigger data-testid="select-scenario-category">
                  <SelectValue placeholder="Выберите категорию" />
                </SelectTrigger>
                <SelectContent>
                  {scenarioCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="scenario-image">Фото-фон (URL)</Label>
              <Input
                id="scenario-image"
                value={newScenarioImageUrl}
                onChange={(e) => setNewScenarioImageUrl(e.target.value)}
                placeholder="https://example.com/scenario-bg.jpg"
                data-testid="input-scenario-image"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="scenario-included">Что входит (через запятую)</Label>
              <Textarea
                id="scenario-included"
                value={newScenarioIncludedOptions}
                onChange={(e) => setNewScenarioIncludedOptions(e.target.value)}
                placeholder="Трансфер, Ужин в ресторане, Букет цветов, Фотограф"
                rows={2}
                data-testid="input-scenario-included"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddScenarioModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!newScenarioName) {
                  toast({ title: "Ошибка", description: "Название обязательно", variant: "destructive" });
                  return;
                }
                const includedArr = newScenarioIncludedOptions
                  ? newScenarioIncludedOptions.split(",").map(s => s.trim()).filter(Boolean)
                  : undefined;
                createScenarioMutation.mutate({
                  name: newScenarioName,
                  description: newScenarioDescription || undefined,
                  minPrice: newScenarioMinPrice || undefined,
                  maxPrice: newScenarioMaxPrice || undefined,
                  categoryId: newScenarioCategoryId || undefined,
                  imageUrl: newScenarioImageUrl || undefined,
                  includedOptions: includedArr,
                });
              }}
              disabled={createScenarioMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-add-scenario"
            >
              {createScenarioMutation.isPending ? "Создание..." : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Scenario Modal */}
      <Dialog open={showEditScenarioModal} onOpenChange={setShowEditScenarioModal}>
        <DialogContent className="max-h-[85vh] flex flex-col overflow-hidden">
          <DialogHeader className="shrink-0">
            <DialogTitle>Редактировать сценарий</DialogTitle>
            <DialogDescription>Изменение параметров сценария</DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto pr-2" style={{ maxHeight: "calc(85vh - 180px)" }}>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-scenario-name">Название *</Label>
                <Input
                  id="edit-scenario-name"
                  value={newScenarioName}
                  onChange={(e) => setNewScenarioName(e.target.value)}
                  placeholder="Название сценария"
                  data-testid="input-edit-scenario-name"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-scenario-description">Описание</Label>
                <Textarea
                  id="edit-scenario-description"
                  value={newScenarioDescription}
                  onChange={(e) => setNewScenarioDescription(e.target.value)}
                  placeholder="Описание сценария"
                  data-testid="input-edit-scenario-description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-scenario-min-price">Мин. цена (₽)</Label>
                  <Input
                    id="edit-scenario-min-price"
                    type="number"
                    value={newScenarioMinPrice}
                    onChange={(e) => setNewScenarioMinPrice(e.target.value)}
                    placeholder="4900"
                    data-testid="input-edit-scenario-min-price"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-scenario-max-price">Макс. цена (₽)</Label>
                  <Input
                    id="edit-scenario-max-price"
                    type="number"
                    value={newScenarioMaxPrice}
                    onChange={(e) => setNewScenarioMaxPrice(e.target.value)}
                    placeholder="15000"
                    data-testid="input-edit-scenario-max-price"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Категория</Label>
                <Select value={newScenarioCategoryId} onValueChange={setNewScenarioCategoryId}>
                  <SelectTrigger data-testid="select-edit-scenario-category">
                    <SelectValue placeholder="Выберите категорию" />
                  </SelectTrigger>
                  <SelectContent>
                    {scenarioCategories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-scenario-image">Фото-фон (URL)</Label>
                <Input
                  id="edit-scenario-image"
                  value={newScenarioImageUrl}
                  onChange={(e) => setNewScenarioImageUrl(e.target.value)}
                  placeholder="https://example.com/scenario-bg.jpg"
                  data-testid="input-edit-scenario-image"
                />
                {newScenarioImageUrl && (
                  <div className="relative w-full h-24 rounded-md overflow-hidden bg-muted">
                    <img src={newScenarioImageUrl} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-scenario-included">Что входит (через запятую)</Label>
                <Textarea
                  id="edit-scenario-included"
                  value={newScenarioIncludedOptions}
                  onChange={(e) => setNewScenarioIncludedOptions(e.target.value)}
                  placeholder="Трансфер, Ужин в ресторане, Букет цветов, Фотограф"
                  rows={3}
                  data-testid="input-edit-scenario-included"
                />
                {newScenarioIncludedOptions && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {newScenarioIncludedOptions.split(",").map((item, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">{item.trim()}</Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          <DialogFooter className="shrink-0 pt-4">
            <Button variant="outline" onClick={() => setShowEditScenarioModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!editingScenario || !newScenarioName) {
                  toast({ title: "Ошибка", description: "Название обязательно", variant: "destructive" });
                  return;
                }
                const includedArr = newScenarioIncludedOptions
                  ? newScenarioIncludedOptions.split(",").map(s => s.trim()).filter(Boolean)
                  : undefined;
                updateScenarioMutation.mutate({
                  id: editingScenario.id,
                  data: {
                    name: newScenarioName,
                    description: newScenarioDescription,
                    minPrice: newScenarioMinPrice,
                    maxPrice: newScenarioMaxPrice,
                    categoryId: newScenarioCategoryId || undefined,
                    imageUrl: newScenarioImageUrl || undefined,
                    includedOptions: includedArr,
                  },
                });
              }}
              disabled={updateScenarioMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-edit-scenario"
            >
              {updateScenarioMutation.isPending ? "Сохранение..." : "Сохранить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Category Modal */}
      <Dialog open={showAddCategoryModal} onOpenChange={setShowAddCategoryModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добавить категорию</DialogTitle>
            <DialogDescription>Создание новой категории сценариев</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="category-name">Название *</Label>
              <Input
                id="category-name"
                value={newCategoryName}
                onChange={(e) => {
                  setNewCategoryName(e.target.value);
                  setNewCategorySlug(e.target.value.toLowerCase().replace(/\s+/g, '-').replace(/[^a-zа-я0-9-]/g, ''));
                }}
                placeholder="Мини-интриги"
                data-testid="input-category-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="category-slug">Slug *</Label>
              <Input
                id="category-slug"
                value={newCategorySlug}
                onChange={(e) => setNewCategorySlug(e.target.value)}
                placeholder="mini-intrigi"
                data-testid="input-category-slug"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddCategoryModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!newCategoryName || !newCategorySlug) {
                  toast({ title: "Ошибка", description: "Название и slug обязательны", variant: "destructive" });
                  return;
                }
                createCategoryMutation.mutate({
                  name: newCategoryName,
                  slug: newCategorySlug,
                });
              }}
              disabled={createCategoryMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-add-category"
            >
              {createCategoryMutation.isPending ? "Создание..." : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Box Modal */}
      <Dialog open={showAddBoxModal} onOpenChange={setShowAddBoxModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Добавить бокс</DialogTitle>
            <DialogDescription>Создание нового готового решения</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="box-name">Название *</Label>
              <Input
                id="box-name"
                value={newBoxName}
                onChange={(e) => setNewBoxName(e.target.value)}
                placeholder='Бокс «Полночный Нуар»'
                data-testid="input-box-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="box-description">Описание</Label>
              <Textarea
                id="box-description"
                value={newBoxDescription}
                onChange={(e) => setNewBoxDescription(e.target.value)}
                placeholder="Описание содержимого бокса"
                data-testid="input-box-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="box-price">Цена (₽) *</Label>
              <Input
                id="box-price"
                type="number"
                value={newBoxPrice}
                onChange={(e) => setNewBoxPrice(e.target.value)}
                placeholder="19500"
                data-testid="input-box-price"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="box-included">Что входит</Label>
              <Textarea
                id="box-included"
                value={newBoxIncludedItems}
                onChange={(e) => setNewBoxIncludedItems(e.target.value)}
                placeholder="Каждый пункт на новой строке:&#10;Конверт с приглашением&#10;Шифровальная карта&#10;Гильза с координатами"
                rows={4}
                data-testid="input-box-included"
              />
              <p className="text-xs text-muted-foreground">Каждый пункт на новой строке</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddBoxModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!newBoxName || !newBoxPrice) {
                  toast({ title: "Ошибка", description: "Название и цена обязательны", variant: "destructive" });
                  return;
                }
                const includedItems = newBoxIncludedItems.split("\n").map(s => s.trim()).filter(Boolean);
                createBoxMutation.mutate({
                  name: newBoxName,
                  description: newBoxDescription || undefined,
                  basePrice: newBoxPrice,
                  includedItems: includedItems.length > 0 ? includedItems : undefined,
                });
              }}
              disabled={createBoxMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-add-box"
            >
              {createBoxMutation.isPending ? "Создание..." : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Box Modal */}
      <Dialog open={showEditBoxModal} onOpenChange={setShowEditBoxModal}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Редактировать бокс</DialogTitle>
            <DialogDescription>Изменение параметров бокса</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-box-name">Название *</Label>
              <Input
                id="edit-box-name"
                value={newBoxName}
                onChange={(e) => setNewBoxName(e.target.value)}
                placeholder='Бокс «Полночный Нуар»'
                data-testid="input-edit-box-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-box-description">Описание</Label>
              <Textarea
                id="edit-box-description"
                value={newBoxDescription}
                onChange={(e) => setNewBoxDescription(e.target.value)}
                placeholder="Описание содержимого бокса"
                data-testid="input-edit-box-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-box-price">Цена (₽) *</Label>
              <Input
                id="edit-box-price"
                type="number"
                value={newBoxPrice}
                onChange={(e) => setNewBoxPrice(e.target.value)}
                placeholder="19500"
                data-testid="input-edit-box-price"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-box-included">Что входит</Label>
              <Textarea
                id="edit-box-included"
                value={newBoxIncludedItems}
                onChange={(e) => setNewBoxIncludedItems(e.target.value)}
                placeholder="Каждый пункт на новой строке:&#10;Конверт с приглашением&#10;Шифровальная карта&#10;Гильза с координатами"
                rows={4}
                data-testid="input-edit-box-included"
              />
              <p className="text-xs text-muted-foreground">Каждый пункт на новой строке</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditBoxModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!editingBox || !newBoxName || !newBoxPrice) {
                  toast({ title: "Ошибка", description: "Название и цена обязательны", variant: "destructive" });
                  return;
                }
                const includedItems = newBoxIncludedItems.split("\n").map(s => s.trim()).filter(Boolean);
                updateBoxMutation.mutate({
                  id: editingBox.id,
                  data: {
                    name: newBoxName,
                    description: newBoxDescription,
                    basePrice: newBoxPrice,
                    includedItems: includedItems.length > 0 ? includedItems : null,
                  },
                });
              }}
              disabled={updateBoxMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-edit-box"
            >
              {updateBoxMutation.isPending ? "Сохранение..." : "Сохранить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Partner Modal */}
      <Dialog open={showAddPartnerModal} onOpenChange={setShowAddPartnerModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добавить партнёра</DialogTitle>
            <DialogDescription>Создание нового партнёра платформы</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="partner-name">Название *</Label>
              <Input
                id="partner-name"
                value={newPartnerName}
                onChange={(e) => setNewPartnerName(e.target.value)}
                placeholder="ООО Цветы Люкс"
                data-testid="input-partner-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="partner-description">Описание</Label>
              <Textarea
                id="partner-description"
                value={newPartnerDescription}
                onChange={(e) => setNewPartnerDescription(e.target.value)}
                placeholder="Премиальный флорист с доставкой по Москве"
                data-testid="input-partner-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="partner-category">Категория</Label>
              <Input
                id="partner-category"
                value={newPartnerCategory}
                onChange={(e) => setNewPartnerCategory(e.target.value)}
                placeholder="Флористы, Рестораны, Транспорт..."
                data-testid="input-partner-category"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="partner-logo">URL логотипа</Label>
              <Input
                id="partner-logo"
                value={newPartnerLogoUrl}
                onChange={(e) => setNewPartnerLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                data-testid="input-partner-logo"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="partner-website">Сайт</Label>
              <Input
                id="partner-website"
                value={newPartnerWebsiteUrl}
                onChange={(e) => setNewPartnerWebsiteUrl(e.target.value)}
                placeholder="https://partner-website.com"
                data-testid="input-partner-website"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddPartnerModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!newPartnerName) {
                  toast({ title: "Ошибка", description: "Название обязательно", variant: "destructive" });
                  return;
                }
                createPartnerMutation.mutate({
                  name: newPartnerName,
                  description: newPartnerDescription || undefined,
                  category: newPartnerCategory || undefined,
                  logoUrl: newPartnerLogoUrl || undefined,
                  websiteUrl: newPartnerWebsiteUrl || undefined,
                });
              }}
              disabled={createPartnerMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-add-partner"
            >
              {createPartnerMutation.isPending ? "Создание..." : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Partner Modal */}
      <Dialog open={showEditPartnerModal} onOpenChange={setShowEditPartnerModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Редактировать партнёра</DialogTitle>
            <DialogDescription>Изменение параметров партнёра</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-partner-name">Название *</Label>
              <Input
                id="edit-partner-name"
                value={newPartnerName}
                onChange={(e) => setNewPartnerName(e.target.value)}
                placeholder="ООО Цветы Люкс"
                data-testid="input-edit-partner-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-partner-description">Описание</Label>
              <Textarea
                id="edit-partner-description"
                value={newPartnerDescription}
                onChange={(e) => setNewPartnerDescription(e.target.value)}
                placeholder="Премиальный флорист с доставкой по Москве"
                data-testid="input-edit-partner-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-partner-category">Категория</Label>
              <Input
                id="edit-partner-category"
                value={newPartnerCategory}
                onChange={(e) => setNewPartnerCategory(e.target.value)}
                placeholder="Флористы, Рестораны, Транспорт..."
                data-testid="input-edit-partner-category"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-partner-logo">URL логотипа</Label>
              <Input
                id="edit-partner-logo"
                value={newPartnerLogoUrl}
                onChange={(e) => setNewPartnerLogoUrl(e.target.value)}
                placeholder="https://example.com/logo.png"
                data-testid="input-edit-partner-logo"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-partner-website">Сайт</Label>
              <Input
                id="edit-partner-website"
                value={newPartnerWebsiteUrl}
                onChange={(e) => setNewPartnerWebsiteUrl(e.target.value)}
                placeholder="https://partner-website.com"
                data-testid="input-edit-partner-website"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditPartnerModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!editingPartner || !newPartnerName) {
                  toast({ title: "Ошибка", description: "Название обязательно", variant: "destructive" });
                  return;
                }
                updatePartnerMutation.mutate({
                  id: editingPartner.id,
                  data: {
                    name: newPartnerName,
                    description: newPartnerDescription,
                    category: newPartnerCategory,
                    logoUrl: newPartnerLogoUrl,
                    websiteUrl: newPartnerWebsiteUrl,
                  },
                });
              }}
              disabled={updatePartnerMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-edit-partner"
            >
              {updatePartnerMutation.isPending ? "Сохранение..." : "Сохранить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Product Modal */}
      <Dialog open={showAddProductModal} onOpenChange={setShowAddProductModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Добавить товар</DialogTitle>
            <DialogDescription>Создание нового товара или услуги</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="product-name">Название *</Label>
              <Input
                id="product-name"
                value={newProductName}
                onChange={(e) => setNewProductName(e.target.value)}
                placeholder="Букет пионов"
                data-testid="input-product-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-description">Описание</Label>
              <Textarea
                id="product-description"
                value={newProductDescription}
                onChange={(e) => setNewProductDescription(e.target.value)}
                placeholder="Роскошный букет из 21 пиона"
                data-testid="input-product-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-price">Цена *</Label>
              <Input
                id="product-price"
                value={newProductPrice}
                onChange={(e) => setNewProductPrice(e.target.value)}
                placeholder="8900"
                type="number"
                data-testid="input-product-price"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-category">Категория *</Label>
              <Select value={newProductCategory} onValueChange={setNewProductCategory}>
                <SelectTrigger data-testid="select-product-category">
                  <SelectValue placeholder="Выберите категорию" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dress">Одежда</SelectItem>
                  <SelectItem value="flowers">Цветы</SelectItem>
                  <SelectItem value="restaurant">Ресторан</SelectItem>
                  <SelectItem value="activity">Активности</SelectItem>
                  <SelectItem value="transport">Транспорт</SelectItem>
                  <SelectItem value="card">Открытки</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="product-partner">Партнёр</Label>
              <Select value={newProductPartnerId} onValueChange={setNewProductPartnerId}>
                <SelectTrigger data-testid="select-product-partner">
                  <SelectValue placeholder="Выберите партнёра (опционально)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Без партнёра</SelectItem>
                  {allPartners.map((partner) => (
                    <SelectItem key={partner.id} value={partner.id}>{partner.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddProductModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!newProductName || !newProductPrice) {
                  toast({ title: "Ошибка", description: "Название и цена обязательны", variant: "destructive" });
                  return;
                }
                createProductMutation.mutate({
                  name: newProductName,
                  description: newProductDescription || undefined,
                  price: newProductPrice,
                  category: newProductCategory,
                  partnerId: newProductPartnerId || undefined,
                });
              }}
              disabled={createProductMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-add-product"
            >
              {createProductMutation.isPending ? "Создание..." : "Создать"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Product Modal */}
      <Dialog open={showEditProductModal} onOpenChange={setShowEditProductModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Редактировать товар</DialogTitle>
            <DialogDescription>Изменение параметров товара</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-product-name">Название *</Label>
              <Input
                id="edit-product-name"
                value={newProductName}
                onChange={(e) => setNewProductName(e.target.value)}
                placeholder="Букет пионов"
                data-testid="input-edit-product-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-description">Описание</Label>
              <Textarea
                id="edit-product-description"
                value={newProductDescription}
                onChange={(e) => setNewProductDescription(e.target.value)}
                placeholder="Роскошный букет из 21 пиона"
                data-testid="input-edit-product-description"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-price">Цена *</Label>
              <Input
                id="edit-product-price"
                value={newProductPrice}
                onChange={(e) => setNewProductPrice(e.target.value)}
                placeholder="8900"
                type="number"
                data-testid="input-edit-product-price"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-category">Категория *</Label>
              <Select value={newProductCategory} onValueChange={setNewProductCategory}>
                <SelectTrigger data-testid="select-edit-product-category">
                  <SelectValue placeholder="Выберите категорию" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dress">Одежда</SelectItem>
                  <SelectItem value="flowers">Цветы</SelectItem>
                  <SelectItem value="restaurant">Ресторан</SelectItem>
                  <SelectItem value="activity">Активности</SelectItem>
                  <SelectItem value="transport">Транспорт</SelectItem>
                  <SelectItem value="card">Открытки</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-product-partner">Партнёр</Label>
              <Select value={newProductPartnerId} onValueChange={setNewProductPartnerId}>
                <SelectTrigger data-testid="select-edit-product-partner">
                  <SelectValue placeholder="Выберите партнёра (опционально)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">Без партнёра</SelectItem>
                  {allPartners.map((partner) => (
                    <SelectItem key={partner.id} value={partner.id}>{partner.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditProductModal(false)}>
              Отмена
            </Button>
            <Button
              onClick={() => {
                if (!editingProduct || !newProductName || !newProductPrice) {
                  toast({ title: "Ошибка", description: "Название и цена обязательны", variant: "destructive" });
                  return;
                }
                updateProductMutation.mutate({
                  id: editingProduct.id,
                  data: {
                    name: newProductName,
                    description: newProductDescription,
                    price: newProductPrice,
                    category: newProductCategory,
                    partnerId: newProductPartnerId || undefined,
                  },
                });
              }}
              disabled={updateProductMutation.isPending}
              className="bg-[#C4A484]"
              data-testid="button-confirm-edit-product"
            >
              {updateProductMutation.isPending ? "Сохранение..." : "Сохранить"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
