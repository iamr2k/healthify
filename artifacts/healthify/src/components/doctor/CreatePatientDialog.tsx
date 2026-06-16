import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { createUser } from "@/lib/firestore";
import type { AppUser } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  name: z.string().min(2, "Name is required"),
  phone: z.string().min(5, "Phone is required"),
  age: z.coerce.number().min(0).max(150).optional().or(z.literal("")),
  sex: z.enum(["male", "female", "other", ""]).optional(),
  height: z.coerce.number().min(0).max(300).optional().or(z.literal("")),
  weight: z.coerce.number().min(0).max(500).optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  currentUser: AppUser;
}

export default function CreatePatientDialog({ open, onClose, currentUser }: Props) {
  const { toast } = useToast();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", age: "", sex: "", height: "", weight: "" },
  });

  const onSubmit = async (data: FormValues) => {
    try {
      // Generate a unique non-sequential 5-digit patient ID from shuffled timestamp digits
      const generate5DigitId = () => {
        const digits = Date.now().toString().split("").sort(() => Math.random() - 0.5).join("").slice(0, 5);
        return digits;
      };
      const patientId = generate5DigitId();
      const uid = `patient_${patientId}`;
      const newPatient: AppUser = {
        uid,
        name: data.name,
        phone: data.phone,
        email: "",
        role: "patient",
        status: "approved",
        createdAt: new Date().toISOString(),
        createdBy: currentUser.uid,
        createdByName: currentUser.name,
      };
      const npAny = newPatient as unknown as Record<string, unknown>;
      if (data.age !== "") npAny.age = data.age as number;
      if (data.sex !== "") npAny.sex = data.sex as AppUser["sex"];
      if (data.height !== "") npAny.height = data.height as number;
      if (data.weight !== "") npAny.weight = data.weight as number;
      await createUser(newPatient);
      toast({ title: "Patient created successfully", description: `ID: ${patientId}` });
      form.reset();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      toast({ title: "Error creating patient", description: msg, variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="glass rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New Patient</DialogTitle>
          <DialogDescription>
            Fill in the patient's details. Name and phone are required.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Input data-testid="input-patient-name" placeholder="Jane Doe" className="rounded-xl bg-background/50" {...field} />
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
                  <FormLabel>Phone <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Input data-testid="input-patient-phone" placeholder="+1 234 567 8900" className="rounded-xl bg-background/50" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="age"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Age</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Years" className="rounded-xl bg-background/50" {...field} />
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
                        className="flex h-10 w-full rounded-xl border border-input bg-background/50 px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        {...field}
                      >
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="height"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Height (cm)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="cm" className="rounded-xl bg-background/50" {...field} />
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
                      <Input type="number" placeholder="kg" className="rounded-xl bg-background/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" className="flex-1 rounded-xl" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" className="flex-1 rounded-xl" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Creating..." : "Create Patient"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
