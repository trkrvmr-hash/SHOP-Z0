import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Heart, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";

const registrationSchema = z.object({
  phone: z.string()
    .min(10, "Введите корректный номер телефона")
    .regex(/^[\d\s\+\-\(\)]+$/, "Номер телефона может содержать только цифры и символы +, -, (, )"),
  email: z.string()
    .email("Введите корректный email"),
  birthDate: z.string()
    .min(1, "Укажите дату рождения")
    .refine((date) => {
      const birthDate = new Date(date);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      return age >= 18;
    }, "Вам должно быть не менее 18 лет"),
  gender: z.enum(["male", "female"], {
    required_error: "Выберите пол",
  }),
});

type RegistrationFormData = z.infer<typeof registrationSchema>;

interface RegistrationFormProps {
  onComplete: () => void;
}

export function RegistrationForm({ onComplete }: RegistrationFormProps) {
  const { toast } = useToast();
  const [step, setStep] = useState(1);

  const form = useForm<RegistrationFormData>({
    resolver: zodResolver(registrationSchema),
    defaultValues: {
      phone: "",
      email: "",
      birthDate: "",
      gender: undefined,
    },
  });

  const registerMutation = useMutation({
    mutationFn: async (data: RegistrationFormData) => {
      const response = await apiRequest("POST", "/api/register-profile", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user-profile"] });
      toast({
        title: "Регистрация завершена",
        description: "Добро пожаловать в AETHEL",
      });
      onComplete();
    },
    onError: (error: any) => {
      toast({
        title: "Ошибка регистрации",
        description: error.message || "Не удалось завершить регистрацию",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: RegistrationFormData) => {
    registerMutation.mutate(data);
  };

  const nextStep = async () => {
    let fieldsToValidate: (keyof RegistrationFormData)[] = [];
    
    if (step === 1) {
      fieldsToValidate = ["phone", "email"];
    } else if (step === 2) {
      fieldsToValidate = ["birthDate", "gender"];
    }

    const isValid = await form.trigger(fieldsToValidate);
    if (isValid) {
      if (step === 2) {
        form.handleSubmit(onSubmit)();
      } else {
        setStep(step + 1);
      }
    }
  };

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Heart className="h-12 w-12 text-primary" />
          </div>
          <CardTitle className="text-2xl">Добро пожаловать в AETHEL</CardTitle>
          <CardDescription>
            Заполните данные для завершения регистрации
          </CardDescription>
          <div className="flex justify-center gap-2 mt-4">
            <div className={`h-2 w-16 rounded-full ${step >= 1 ? 'bg-primary' : 'bg-muted'}`} />
            <div className={`h-2 w-16 rounded-full ${step >= 2 ? 'bg-primary' : 'bg-muted'}`} />
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {step === 1 && (
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Номер телефона</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="+7 (999) 123-45-67"
                            {...field}
                            data-testid="input-registration-phone"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="your@email.com"
                            {...field}
                            data-testid="input-registration-email"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <FormField
                    control={form.control}
                    name="birthDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Дата рождения</FormLabel>
                        <FormControl>
                          <Input
                            type="date"
                            {...field}
                            data-testid="input-registration-birthdate"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Пол</FormLabel>
                        <FormControl>
                          <RadioGroup
                            onValueChange={field.onChange}
                            value={field.value}
                            className="flex gap-4"
                          >
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="female" id="female" data-testid="radio-registration-female" />
                              <Label htmlFor="female">Женский</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                              <RadioGroupItem value="male" id="male" data-testid="radio-registration-male" />
                              <Label htmlFor="male">Мужской</Label>
                            </div>
                          </RadioGroup>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              )}

              <div className="flex gap-3">
                {step > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep(step - 1)}
                    className="flex-1"
                    data-testid="button-registration-back"
                  >
                    Назад
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={nextStep}
                  disabled={registerMutation.isPending}
                  className="flex-1"
                  data-testid="button-registration-next"
                >
                  {registerMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {step === 2 ? "Завершить" : "Далее"}
                </Button>
              </div>

              <p className="text-xs text-muted-foreground text-center">
                Эти данные нельзя будет изменить после регистрации
              </p>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
