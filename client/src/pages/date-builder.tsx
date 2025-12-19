import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Heart, ArrowLeft, ArrowRight, Calendar as CalendarIcon, Gift, Car, Plus, Minus, Check, CreditCard, Sparkles, ShoppingCart } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { DateSession, ExperienceOption, DateSessionOption } from "@shared/schema";
import { CartDrawer } from "@/components/cart-drawer";

type SessionWithOptions = DateSession & { options: DateSessionOption[] };

const STEPS = [
  { id: "options", title: "Выбор опций", icon: Gift },
  { id: "details", title: "Детали", icon: CalendarIcon },
  { id: "recipient", title: "Получатель", icon: Heart },
  { id: "review", title: "Подтверждение", icon: Check },
];

const CATEGORY_LABELS: Record<string, string> = {
  dress: "Платье",
  flowers: "Цветы",
  restaurant: "Ресторан",
  activity: "Активность",
  transport: "Транспорт",
  card: "Открытка",
};

export default function DateBuilder() {
  const params = useParams();
  const sessionId = params.id as string;
  const [, setLocation] = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [personalMessage, setPersonalMessage] = useState("");
  const [includeTaxi, setIncludeTaxi] = useState(false);
  const [recipientCode, setRecipientCode] = useState("");
  const [recipientLinked, setRecipientLinked] = useState(false);
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const { data: session, isLoading: sessionLoading } = useQuery<SessionWithOptions>({
    queryKey: ["/api/date-sessions", sessionId],
    enabled: isAuthenticated && !!sessionId,
  });

  const { data: options = [] } = useQuery<ExperienceOption[]>({
    queryKey: ["/api/experience-options"],
    enabled: isAuthenticated,
  });

  const updateSessionMutation = useMutation({
    mutationFn: async (data: Partial<DateSession>) => {
      return apiRequest("PATCH", `/api/date-sessions/${sessionId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/date-sessions", sessionId] });
    },
  });

  const addOptionMutation = useMutation({
    mutationFn: async (optionId: string) => {
      return apiRequest("POST", `/api/date-sessions/${sessionId}/options`, { optionId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/date-sessions", sessionId] });
      toast({ title: "Опция добавлена" });
    },
  });

  const removeOptionMutation = useMutation({
    mutationFn: async (optionRecordId: string) => {
      return apiRequest("DELETE", `/api/date-sessions/${sessionId}/options/${optionRecordId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/date-sessions", sessionId] });
      toast({ title: "Опция удалена" });
    },
  });

  const linkRecipientMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await apiRequest("POST", `/api/date-sessions/${sessionId}/link-recipient`, { code });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/date-sessions", sessionId] });
      setRecipientLinked(true);
      toast({ title: "Получатель привязан" });
    },
    onError: () => {
      toast({ title: "Код не найден", description: "Проверьте код и попробуйте снова", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (session?.scheduledDate) {
      setSelectedDate(new Date(session.scheduledDate));
    }
    if (session?.personalMessage) {
      setPersonalMessage(session.personalMessage);
    }
    if (session?.includeTaxi !== undefined && session.includeTaxi !== null) {
      setIncludeTaxi(session.includeTaxi);
    }
    if (session?.recipientId) {
      setRecipientLinked(true);
    }
  }, [session]);

  if (authLoading || sessionLoading) {
    return (
      <div className="min-h-screen bg-[#0F1A2B] p-8">
        <div className="max-w-4xl mx-auto space-y-6">
          <Skeleton className="h-16 w-full bg-white/10" />
          <Skeleton className="h-96 w-full bg-white/10" />
        </div>
      </div>
    );
  }

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation("/");
    }
  }, [authLoading, isAuthenticated, setLocation]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#0F1A2B] flex items-center justify-center">
        <Skeleton className="h-16 w-64 bg-white/10" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-[#0F1A2B] flex items-center justify-center">
        <div className="text-center">
          <p className="text-[#F8F5F0] text-xl mb-4">Сессия не найдена</p>
          <Button onClick={() => setLocation("/patron")} variant="outline" className="border-white/30 text-[#F8F5F0]">
            Вернуться
          </Button>
        </div>
      </div>
    );
  }

  const selectedOptionIds = session.options?.map(o => o.optionId) || [];
  const groupedOptions = options.reduce((acc, opt) => {
    if (!acc[opt.category]) acc[opt.category] = [];
    acc[opt.category].push(opt);
    return acc;
  }, {} as Record<string, ExperienceOption[]>);

  const subtotal = parseFloat(session.subtotal || "0");
  const serviceFee = parseFloat(session.serviceFee || "0");
  const total = parseFloat(session.total || "0");

  const handleNextStep = async () => {
    if (currentStep === 1) {
      await updateSessionMutation.mutateAsync({
        scheduledDate: selectedDate,
        personalMessage,
        includeTaxi,
      });
    }
    if (currentStep === 2 && !recipientLinked) {
      toast({ title: "Введите код получателя", variant: "destructive" });
      return;
    }
    setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
  };

  const handlePrevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  };

  const handleConfirm = async () => {
    await updateSessionMutation.mutateAsync({
      status: "pending_payment",
    });
    toast({ 
      title: "Свидание готово к оплате", 
      description: "Переход к оплате..." 
    });
    setLocation("/patron");
  };

  return (
    <div className="min-h-screen bg-[#0F1A2B] text-[#F8F5F0]">
      {/* Header */}
      <header className="border-b border-white/10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            {/* Left side - back button */}
            <Button variant="ghost" size="icon" onClick={() => setLocation("/patron")} className="text-[#F8F5F0] hover:bg-white/10" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            
            {/* Center - Logo (clickable) */}
            <button 
              onClick={() => setLocation("/")} 
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              data-testid="button-logo"
            >
              <Heart className="h-6 w-6 text-[#B03060] fill-[#B03060]" />
              <span className="font-serif text-xl tracking-widest">AETHEL</span>
            </button>
            
            {/* Right side - Cart & Progress */}
            <div className="flex items-center gap-4">
              <CartDrawer sessionId={sessionId} />
              <div className="flex items-center gap-2">
                {STEPS.map((step, index) => (
                  <div key={step.id} className="flex items-center">
                    <div 
                      className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        index <= currentStep ? "bg-[#B03060]" : "bg-white/10"
                      }`}
                    >
                      <step.icon className="h-4 w-4" />
                    </div>
                    {index < STEPS.length - 1 && (
                      <div className={`w-12 h-0.5 mx-1 ${index < currentStep ? "bg-[#B03060]" : "bg-white/10"}`} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto">
          <div className="grid lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <h1 className="font-serif text-3xl mb-2">{STEPS[currentStep].title}</h1>
              <p className="text-[#F8F5F0]/60 mb-8">
                {currentStep === 0 && "Выберите, что включить в ваше идеальное свидание"}
                {currentStep === 1 && "Укажите дату и добавьте личное послание"}
                {currentStep === 2 && "Введите код получателя сюрприза"}
                {currentStep === 3 && "Проверьте детали перед оплатой"}
              </p>

              {/* Step 0: Options Selection */}
              {currentStep === 0 && (
                <div className="space-y-8">
                  {Object.entries(groupedOptions).map(([category, categoryOptions]) => (
                    <div key={category}>
                      <h2 className="font-semibold text-lg mb-4 flex items-center gap-2">
                        <Sparkles className="h-5 w-5 text-[#FFD700]" />
                        {CATEGORY_LABELS[category] || category}
                      </h2>
                      <div className="grid gap-4">
                        {categoryOptions.map((option) => {
                          const isSelected = selectedOptionIds.includes(option.id);
                          const sessionOption = session.options?.find(o => o.optionId === option.id);
                          
                          return (
                            <Card 
                              key={option.id} 
                              className={`bg-white/5 border-white/10 transition-colors ${
                                isSelected ? "border-[#B03060] bg-[#B03060]/10" : "hover:border-white/20"
                              }`}
                            >
                              <CardContent className="p-4">
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-1">
                                      <p className="font-medium text-[#F8F5F0]">{option.name}</p>
                                      {option.isFeatured && (
                                        <Badge className="bg-[#FFD700] text-[#0F1A2B]">Premium</Badge>
                                      )}
                                    </div>
                                    {option.description && (
                                      <p className="text-sm text-[#F8F5F0]/60">{option.description}</p>
                                    )}
                                  </div>
                                  
                                  <div className="flex items-center gap-4">
                                    <p className="font-semibold text-[#FFD700]">
                                      {parseFloat(option.price).toLocaleString("ru-RU")} ₽
                                    </p>
                                    
                                    {isSelected ? (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => sessionOption && removeOptionMutation.mutate(sessionOption.id)}
                                        disabled={removeOptionMutation.isPending}
                                        className="border-[#B03060] text-[#B03060] hover:bg-[#B03060]/20"
                                        data-testid={`button-remove-${option.id}`}
                                      >
                                        <Minus className="h-4 w-4" />
                                      </Button>
                                    ) : (
                                      <Button
                                        size="sm"
                                        onClick={() => addOptionMutation.mutate(option.id)}
                                        disabled={addOptionMutation.isPending}
                                        className="bg-[#B03060] hover:bg-[#8a2550]"
                                        data-testid={`button-add-${option.id}`}
                                      >
                                        <Plus className="h-4 w-4" />
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                  
                  {options.length === 0 && (
                    <Card className="bg-white/5 border-white/10">
                      <CardContent className="p-8 text-center">
                        <Gift className="h-12 w-12 text-[#F8F5F0]/30 mx-auto mb-4" />
                        <p className="text-[#F8F5F0]/60">Опции скоро появятся</p>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}

              {/* Step 1: Details */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <Card className="bg-white/5 border-white/10">
                    <CardHeader>
                      <CardTitle className="text-[#F8F5F0]">Дата свидания</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button 
                            variant="outline" 
                            className="w-full justify-start text-left border-white/20 text-[#F8F5F0] hover:bg-white/10"
                            data-testid="button-select-date"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {selectedDate ? format(selectedDate, "d MMMM yyyy", { locale: ru }) : "Выберите дату"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={selectedDate}
                            onSelect={setSelectedDate}
                            disabled={(date) => date < new Date()}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-white/5 border-white/10">
                    <CardHeader>
                      <CardTitle className="text-[#F8F5F0]">Личное послание</CardTitle>
                      <CardDescription className="text-[#F8F5F0]/60">
                        Это сообщение будет добавлено на открытку
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Textarea
                        value={personalMessage}
                        onChange={(e) => setPersonalMessage(e.target.value)}
                        placeholder="Напишите что-то особенное..."
                        className="bg-white/5 border-white/20 text-[#F8F5F0] placeholder:text-white/40 min-h-[120px]"
                        data-testid="input-message"
                      />
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-[#FFD700]/20 flex items-center justify-center">
                            <Car className="h-5 w-5 text-[#FFD700]" />
                          </div>
                          <div>
                            <p className="font-medium text-[#F8F5F0]">Такси для неё</p>
                            <p className="text-sm text-[#F8F5F0]/60">Безопасная дорога домой после свидания</p>
                          </div>
                        </div>
                        <Switch
                          checked={includeTaxi}
                          onCheckedChange={setIncludeTaxi}
                          data-testid="switch-taxi"
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Step 2: Recipient Code */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <Card className="bg-white/5 border-white/10">
                    <CardHeader>
                      <CardTitle className="text-[#F8F5F0]">Код получателя</CardTitle>
                      <CardDescription className="text-[#F8F5F0]/60">
                        Введите уникальный код вашего партнёра для привязки сюрприза
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {recipientLinked ? (
                        <div className="flex items-center gap-3 p-4 rounded-lg bg-[#B03060]/20 border border-[#B03060]/40">
                          <Check className="h-6 w-6 text-[#B03060]" />
                          <div>
                            <p className="font-medium text-[#F8F5F0]">Получатель привязан</p>
                            <p className="text-sm text-[#F8F5F0]/60">Сюрприз будет доставлен с учётом всех предпочтений</p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col sm:flex-row gap-4">
                          <Input
                            placeholder="Код (например: ABC123)"
                            value={recipientCode}
                            onChange={(e) => setRecipientCode(e.target.value.toUpperCase())}
                            className="bg-white/5 border-white/20 text-[#F8F5F0] text-center uppercase tracking-widest"
                            data-testid="input-recipient-code"
                          />
                          <Button
                            onClick={() => linkRecipientMutation.mutate(recipientCode)}
                            disabled={recipientCode.length < 4 || linkRecipientMutation.isPending}
                            className="bg-[#B03060] hover:bg-[#8a2550]"
                            data-testid="button-link-recipient"
                          >
                            {linkRecipientMutation.isPending ? "Поиск..." : "Привязать"}
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-white/5 border-white/10">
                    <CardContent className="p-6">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#B03060]/20 flex items-center justify-center flex-shrink-0">
                          <Heart className="h-5 w-5 text-[#B03060]" />
                        </div>
                        <div>
                          <p className="font-medium text-[#F8F5F0]">Как это работает</p>
                          <p className="text-sm text-[#F8F5F0]/60 mt-1">
                            Код создаётся автоматически при регистрации получателя. 
                            Попросите партнёра поделиться своим кодом из личного кабинета.
                            Все размеры и предпочтения будут применены автоматически без раскрытия деталей.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Step 3: Review */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <Card className="bg-white/5 border-white/10">
                    <CardHeader>
                      <CardTitle className="text-[#F8F5F0]">Ваш выбор</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {session.options?.map((sessionOpt) => {
                        const option = options.find(o => o.id === sessionOpt.optionId);
                        return (
                          <div key={sessionOpt.id} className="flex items-center justify-between py-2">
                            <div className="flex items-center gap-2">
                              <Check className="h-4 w-4 text-[#B03060]" />
                              <span>{option?.name || "Опция"}</span>
                            </div>
                            <span className="text-[#F8F5F0]/60">
                              {parseFloat(sessionOpt.priceAtSelection).toLocaleString("ru-RU")} ₽
                            </span>
                          </div>
                        );
                      })}
                      
                      {session.options?.length === 0 && (
                        <p className="text-[#F8F5F0]/60 text-center py-4">Опции не выбраны</p>
                      )}
                    </CardContent>
                  </Card>
                  
                  <Card className="bg-white/5 border-white/10">
                    <CardHeader>
                      <CardTitle className="text-[#F8F5F0]">Детали</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-[#F8F5F0]/60">Дата</span>
                        <span>{selectedDate ? format(selectedDate, "d MMMM yyyy", { locale: ru }) : "Не выбрана"}</span>
                      </div>
                      {personalMessage && (
                        <div className="flex justify-between">
                          <span className="text-[#F8F5F0]/60">Послание</span>
                          <span className="text-right max-w-[200px] truncate">{personalMessage}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-[#F8F5F0]/60">Такси</span>
                        <span>{includeTaxi ? "Включено" : "Нет"}</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Navigation */}
              <div className="flex justify-between mt-8">
                <Button
                  variant="outline"
                  onClick={handlePrevStep}
                  disabled={currentStep === 0}
                  className="border-white/20 text-[#F8F5F0] hover:bg-white/10 gap-2"
                  data-testid="button-prev"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Назад
                </Button>
                
                {currentStep < STEPS.length - 1 ? (
                  <Button
                    onClick={handleNextStep}
                    disabled={updateSessionMutation.isPending}
                    className="bg-[#B03060] hover:bg-[#8a2550] gap-2"
                    data-testid="button-next"
                  >
                    Далее
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                ) : (
                  <Button
                    onClick={handleConfirm}
                    disabled={updateSessionMutation.isPending || !selectedDate || !recipientLinked}
                    className="bg-[#FFD700] text-[#0F1A2B] hover:bg-[#e6c300] gap-2"
                    data-testid="button-confirm"
                  >
                    <CreditCard className="h-4 w-4" />
                    К оплате
                  </Button>
                )}
              </div>
            </div>

            {/* Sidebar - Order Summary */}
            <div className="lg:col-span-1">
              <div className="sticky top-8">
                <Card className="bg-white/5 border-white/10">
                  <CardHeader>
                    <CardTitle className="text-[#F8F5F0] flex items-center gap-2">
                      <Gift className="h-5 w-5 text-[#B03060]" />
                      Итого
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-[#F8F5F0]/60">Опции ({session.options?.length || 0})</span>
                        <span>{subtotal.toLocaleString("ru-RU")} ₽</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-[#F8F5F0]/60">Сервисный сбор</span>
                        <span>{serviceFee.toLocaleString("ru-RU")} ₽</span>
                      </div>
                    </div>
                    
                    <Separator className="bg-white/10" />
                    
                    <div className="flex justify-between font-semibold text-lg">
                      <span>Всего</span>
                      <span className="text-[#FFD700]">{total.toLocaleString("ru-RU")} ₽</span>
                    </div>
                    
                    <p className="text-xs text-[#F8F5F0]/40 text-center">
                      Адрес и размеры подбираются автоматически из профиля получательницы
                    </p>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
