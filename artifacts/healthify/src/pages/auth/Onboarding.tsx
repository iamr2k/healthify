import { useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/contexts/AuthContext";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { updateUser } from "@/lib/firestore";
import { useToast } from "@/hooks/use-toast";
import type { AppUser } from "@/lib/types";

const onboardingSchema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().min(5, "Phone number is required"),
  age: z.coerce.number().min(0).max(150).optional().or(z.literal('')),
  sex: z.enum(["male", "female", "other"]).optional(),
  height: z.coerce.number().min(0).max(300).optional().or(z.literal('')),
  weight: z.coerce.number().min(0).max(500).optional().or(z.literal('')),
});

type OnboardingValues = z.infer<typeof onboardingSchema>;

export default function Onboarding() {
  const { appUser, refreshAppUser } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<OnboardingValues>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      name: appUser?.name || "",
      phone: appUser?.phone || "",
      age: appUser?.age || "",
      sex: appUser?.sex || undefined,
      height: appUser?.height || "",
      weight: appUser?.weight || "",
    },
  });

  useEffect(() => {
    if (appUser && appUser.status !== "pending") {
      setLocation("/");
    }
  }, [appUser, setLocation]);

  const onSubmit = async (data: OnboardingValues) => {
    if (!appUser) return;
    try {
      const cleanData: Record<string, unknown> = { name: data.name, phone: data.phone };
      if (data.sex) cleanData.sex = data.sex;
      if (data.age !== '' && data.age !== undefined) cleanData.age = data.age;
      if (data.height !== '' && data.height !== undefined) cleanData.height = data.height;
      if (data.weight !== '' && data.weight !== undefined) cleanData.weight = data.weight;
      
      await updateUser(appUser.uid, cleanData as Partial<AppUser>, appUser.uid, data.name);
      await refreshAppUser();
      setLocation("/pending");
    } catch (err: any) {
      toast({
        title: "Error saving profile",
        description: err.message,
        variant: "destructive"
      });
    }
  };

  return (
    <AuthLayout>
      <div className="text-center mb-6">
        <h1 className="text-xl font-bold tracking-tight">Complete your profile</h1>
        <p className="text-muted-foreground text-sm mt-1">Please provide your details to continue.</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Full Name <span className="text-destructive">*</span></FormLabel>
                <FormControl>
                  <Input placeholder="John Doe" className="bg-background/50 h-11 rounded-xl" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone Number <span className="text-destructive">*</span></FormLabel>
                <FormControl>
                  <Input placeholder="+1 234 567 8900" className="bg-background/50 h-11 rounded-xl" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="age"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Age</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="Years" className="bg-background/50 h-11 rounded-xl" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sex"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sex</FormLabel>
                  <FormControl>
                    <select 
                      className="flex h-11 w-full rounded-xl border border-input bg-background/50 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      {...field}
                    >
                      <option value="">Select...</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="height"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Height (cm)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="cm" className="bg-background/50 h-11 rounded-xl" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="weight"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Weight (kg)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="kg" className="bg-background/50 h-11 rounded-xl" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <Button type="submit" className="w-full h-12 rounded-xl mt-6" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? "Saving..." : "Complete Setup"}
          </Button>
        </form>
      </Form>
    </AuthLayout>
  );
}
