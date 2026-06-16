import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addHealthRecord } from "@/lib/firestore";
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import type { AppUser, RecordType } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Upload } from "lucide-react";

const bpSchema = z.object({
  systolic: z.coerce.number().min(1, "Required"),
  diastolic: z.coerce.number().min(1, "Required"),
  notes: z.string().optional(),
  measuredAt: z.string().min(1, "Required"),
});

const sugarSchema = z.object({
  sugarLevel: z.coerce.number().min(0.1, "Required"),
  sugarUnit: z.enum(["mg/dL", "mmol/L"]),
  notes: z.string().optional(),
  measuredAt: z.string().min(1, "Required"),
});

const weightSchema = z.object({
  weight: z.coerce.number().min(0.1, "Required"),
  weightUnit: z.enum(["kg", "lbs"]),
  notes: z.string().optional(),
  measuredAt: z.string().min(1, "Required"),
});

const heightSchema = z.object({
  height: z.coerce.number().min(0.1, "Required"),
  heightUnit: z.enum(["cm", "in"]),
  notes: z.string().optional(),
  measuredAt: z.string().min(1, "Required"),
});

interface Props {
  open: boolean;
  onClose: () => void;
  patientId: string;
  currentUser: AppUser;
}

const today = format(new Date(), "yyyy-MM-dd");

export default function HealthRecordForm({ open, onClose, patientId, currentUser }: Props) {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<RecordType>("BP");
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docName, setDocName] = useState("");
  const [docNotes, setDocNotes] = useState("");
  const [docDate, setDocDate] = useState(today);
  const [uploading, setUploading] = useState(false);

  const bpForm = useForm({ resolver: zodResolver(bpSchema), defaultValues: { systolic: "" as unknown as number, diastolic: "" as unknown as number, notes: "", measuredAt: today } });
  const sugarForm = useForm({ resolver: zodResolver(sugarSchema), defaultValues: { sugarLevel: "" as unknown as number, sugarUnit: "mg/dL" as const, notes: "", measuredAt: today } });
  const weightForm = useForm({ resolver: zodResolver(weightSchema), defaultValues: { weight: "" as unknown as number, weightUnit: "kg" as const, notes: "", measuredAt: today } });
  const heightForm = useForm({ resolver: zodResolver(heightSchema), defaultValues: { height: "" as unknown as number, heightUnit: "cm" as const, notes: "", measuredAt: today } });

  const handleSave = async (data: Record<string, unknown>, type: RecordType) => {
    try {
      await addHealthRecord(patientId, {
        patientId,
        type,
        ...data,
        createdBy: currentUser.uid,
        createdByName: currentUser.name,
        createdAt: new Date().toISOString(),
      } as Parameters<typeof addHealthRecord>[1]);
      toast({ title: "Record added" });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error";
      toast({ title: "Error", description: msg, variant: "destructive" });
    }
  };

  const handleDocUpload = async () => {
    if (!docFile) return;
    setUploading(true);
    try {
      const storageRef = ref(storage, `users/${patientId}/records/${Date.now()}_${docFile.name}`);
      await uploadBytes(storageRef, docFile);
      const url = await getDownloadURL(storageRef);
      await addHealthRecord(patientId, {
        patientId,
        type: "DOCUMENT",
        documentUrl: url,
        documentName: docName || docFile.name,
        notes: docNotes,
        measuredAt: docDate,
        createdBy: currentUser.uid,
        createdByName: currentUser.name,
        createdAt: new Date().toISOString(),
      });
      toast({ title: "Document uploaded" });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error";
      toast({ title: "Upload failed", description: msg, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const inputCls = "rounded-xl bg-background/50";

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="glass rounded-3xl sm:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Health Record</DialogTitle>
        </DialogHeader>
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as RecordType)} className="mt-2">
          <TabsList className="grid grid-cols-5 w-full rounded-xl h-10 text-xs">
            <TabsTrigger value="BP" className="rounded-lg text-xs">BP</TabsTrigger>
            <TabsTrigger value="SUGAR" className="rounded-lg text-xs">Sugar</TabsTrigger>
            <TabsTrigger value="WEIGHT" className="rounded-lg text-xs">Weight</TabsTrigger>
            <TabsTrigger value="HEIGHT" className="rounded-lg text-xs">Height</TabsTrigger>
            <TabsTrigger value="DOCUMENT" className="rounded-lg text-xs">Doc</TabsTrigger>
          </TabsList>

          <TabsContent value="BP">
            <Form {...bpForm}>
              <form onSubmit={bpForm.handleSubmit((d) => handleSave(d, "BP"))} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={bpForm.control} name="systolic" render={({ field }) => (
                    <FormItem><FormLabel>Systolic (mmHg)</FormLabel><FormControl><Input type="number" placeholder="120" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={bpForm.control} name="diastolic" render={({ field }) => (
                    <FormItem><FormLabel>Diastolic (mmHg)</FormLabel><FormControl><Input type="number" placeholder="80" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <FormField control={bpForm.control} name="measuredAt" render={({ field }) => (
                  <FormItem><FormLabel>Measured Date</FormLabel><FormControl><Input type="date" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={bpForm.control} name="notes" render={({ field }) => (
                  <FormItem><FormLabel>Notes</FormLabel><FormControl><Input placeholder="Optional notes..." className={inputCls} {...field} /></FormControl></FormItem>
                )} />
                <Button type="submit" className="w-full rounded-xl" disabled={bpForm.formState.isSubmitting}>Save Record</Button>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="SUGAR">
            <Form {...sugarForm}>
              <form onSubmit={sugarForm.handleSubmit((d) => handleSave(d, "SUGAR"))} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={sugarForm.control} name="sugarLevel" render={({ field }) => (
                    <FormItem><FormLabel>Sugar Level</FormLabel><FormControl><Input type="number" step="0.1" placeholder="100" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={sugarForm.control} name="sugarUnit" render={({ field }) => (
                    <FormItem><FormLabel>Unit</FormLabel><FormControl>
                      <select className="flex h-10 w-full rounded-xl border border-input bg-background/50 px-3 py-2 text-sm" {...field}>
                        <option value="mg/dL">mg/dL</option>
                        <option value="mmol/L">mmol/L</option>
                      </select>
                    </FormControl></FormItem>
                  )} />
                </div>
                <FormField control={sugarForm.control} name="measuredAt" render={({ field }) => (
                  <FormItem><FormLabel>Measured Date</FormLabel><FormControl><Input type="date" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={sugarForm.control} name="notes" render={({ field }) => (
                  <FormItem><FormLabel>Notes</FormLabel><FormControl><Input placeholder="Optional notes..." className={inputCls} {...field} /></FormControl></FormItem>
                )} />
                <Button type="submit" className="w-full rounded-xl" disabled={sugarForm.formState.isSubmitting}>Save Record</Button>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="WEIGHT">
            <Form {...weightForm}>
              <form onSubmit={weightForm.handleSubmit((d) => handleSave(d, "WEIGHT"))} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={weightForm.control} name="weight" render={({ field }) => (
                    <FormItem><FormLabel>Weight</FormLabel><FormControl><Input type="number" step="0.1" placeholder="70" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={weightForm.control} name="weightUnit" render={({ field }) => (
                    <FormItem><FormLabel>Unit</FormLabel><FormControl>
                      <select className="flex h-10 w-full rounded-xl border border-input bg-background/50 px-3 py-2 text-sm" {...field}>
                        <option value="kg">kg</option>
                        <option value="lbs">lbs</option>
                      </select>
                    </FormControl></FormItem>
                  )} />
                </div>
                <FormField control={weightForm.control} name="measuredAt" render={({ field }) => (
                  <FormItem><FormLabel>Measured Date</FormLabel><FormControl><Input type="date" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={weightForm.control} name="notes" render={({ field }) => (
                  <FormItem><FormLabel>Notes</FormLabel><FormControl><Input placeholder="Optional notes..." className={inputCls} {...field} /></FormControl></FormItem>
                )} />
                <Button type="submit" className="w-full rounded-xl" disabled={weightForm.formState.isSubmitting}>Save Record</Button>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="HEIGHT">
            <Form {...heightForm}>
              <form onSubmit={heightForm.handleSubmit((d) => handleSave(d, "HEIGHT"))} className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-3">
                  <FormField control={heightForm.control} name="height" render={({ field }) => (
                    <FormItem><FormLabel>Height</FormLabel><FormControl><Input type="number" step="0.1" placeholder="170" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={heightForm.control} name="heightUnit" render={({ field }) => (
                    <FormItem><FormLabel>Unit</FormLabel><FormControl>
                      <select className="flex h-10 w-full rounded-xl border border-input bg-background/50 px-3 py-2 text-sm" {...field}>
                        <option value="cm">cm</option>
                        <option value="in">in</option>
                      </select>
                    </FormControl></FormItem>
                  )} />
                </div>
                <FormField control={heightForm.control} name="measuredAt" render={({ field }) => (
                  <FormItem><FormLabel>Measured Date</FormLabel><FormControl><Input type="date" className={inputCls} {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={heightForm.control} name="notes" render={({ field }) => (
                  <FormItem><FormLabel>Notes</FormLabel><FormControl><Input placeholder="Optional notes..." className={inputCls} {...field} /></FormControl></FormItem>
                )} />
                <Button type="submit" className="w-full rounded-xl" disabled={heightForm.formState.isSubmitting}>Save Record</Button>
              </form>
            </Form>
          </TabsContent>

          <TabsContent value="DOCUMENT">
            <div className="space-y-4 mt-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">Document File</label>
                <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-border rounded-2xl cursor-pointer hover:bg-muted/20 transition-colors">
                  <Upload className="w-6 h-6 text-muted-foreground mb-1" />
                  <span className="text-sm text-muted-foreground">{docFile ? docFile.name : "Tap to select file"}</span>
                  <input type="file" className="hidden" onChange={(e) => setDocFile(e.target.files?.[0] ?? null)} />
                </label>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Document Name</label>
                <Input placeholder="e.g. Blood Test Report" className={inputCls} value={docName} onChange={(e) => setDocName(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Measured Date</label>
                <Input type="date" className={inputCls} value={docDate} onChange={(e) => setDocDate(e.target.value)} />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Notes</label>
                <Input placeholder="Optional notes..." className={inputCls} value={docNotes} onChange={(e) => setDocNotes(e.target.value)} />
              </div>
              <Button onClick={handleDocUpload} disabled={!docFile || uploading} className="w-full rounded-xl">
                {uploading ? "Uploading..." : "Upload Document"}
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
