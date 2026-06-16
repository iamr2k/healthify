import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import {
  updateUser,
  subscribeToReviews,
  subscribeToHealthRecords,
} from "@/lib/firestore";
import type { DoctorReview, HealthRecord } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  PenLine,
  Lock,
  FileText,
  Volume2,
  Plus,
  ExternalLink,
  Info,
} from "lucide-react";
import HealthRecordForm from "@/components/doctor/HealthRecordForm";

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

function RecordValue({ record }: { record: HealthRecord }) {
  switch (record.type) {
    case "BP": return <span className="font-semibold text-primary">{record.systolic}/{record.diastolic} <span className="text-xs font-normal text-muted-foreground">mmHg</span></span>;
    case "SUGAR": return <span className="font-semibold text-primary">{record.sugarLevel} <span className="text-xs font-normal text-muted-foreground">{record.sugarUnit}</span></span>;
    case "WEIGHT": return <span className="font-semibold text-primary">{record.weight} <span className="text-xs font-normal text-muted-foreground">{record.weightUnit}</span></span>;
    case "HEIGHT": return <span className="font-semibold text-primary">{record.height} <span className="text-xs font-normal text-muted-foreground">{record.heightUnit}</span></span>;
    case "DOCUMENT": return <a href={record.documentUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary text-sm hover:underline"><ExternalLink className="w-3 h-3" />{record.documentName || "View"}</a>;
    default: return null;
  }
}

const TYPE_COLORS: Record<string, string> = {
  BP: "bg-rose-500/10 text-rose-500 border-rose-500/20",
  SUGAR: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  WEIGHT: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  HEIGHT: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20",
  DOCUMENT: "bg-violet-500/10 text-violet-500 border-violet-500/20",
};

export default function PatientProfile() {
  const { appUser, refreshAppUser } = useAuth();
  const { toast } = useToast();

  const [reviews, setReviews] = useState<DoctorReview[]>([]);
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [editMode, setEditMode] = useState(false);
  const [showRecord, setShowRecord] = useState(false);
  const [editData, setEditData] = useState({
    name: appUser?.name ?? "",
    phone: appUser?.phone ?? "",
    age: appUser?.age?.toString() ?? "",
    sex: appUser?.sex ?? "",
    height: appUser?.height?.toString() ?? "",
    weight: appUser?.weight?.toString() ?? "",
  });

  useEffect(() => {
    if (!appUser) return;
    const unsubReviews = subscribeToReviews(appUser.uid, setReviews);
    const unsubRecords = subscribeToHealthRecords(appUser.uid, setRecords);
    return () => { unsubReviews(); unsubRecords(); };
  }, [appUser]);

  const handleSave = async () => {
    if (!appUser) return;
    try {
      await updateUser(appUser.uid, {
        name: editData.name,
        phone: editData.phone,
        age: editData.age ? Number(editData.age) : undefined,
        sex: (editData.sex as typeof appUser.sex) || undefined,
        height: editData.height ? Number(editData.height) : undefined,
        weight: editData.weight ? Number(editData.weight) : undefined,
      }, appUser.uid, appUser.name);
      await refreshAppUser();
      setEditMode(false);
      toast({ title: "Profile updated" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error";
      toast({ title: "Error saving", description: msg, variant: "destructive" });
    }
  };

  if (!appUser) return null;

  const colors = ["from-cyan-500 to-blue-500", "from-violet-500 to-purple-500", "from-emerald-500 to-teal-500"];
  const colorIdx = appUser.name.charCodeAt(0) % colors.length;
  const inputCls = "rounded-xl bg-background/50 h-10";

  return (
    <DashboardLayout title="My Profile">
      <Card className="glass rounded-3xl mb-6">
        <CardContent className="p-5 flex items-center gap-4">
          <div className={`w-16 h-16 rounded-3xl bg-gradient-to-br ${colors[colorIdx]} flex items-center justify-center text-white font-bold text-xl flex-shrink-0`}>
            {appUser.photoURL
              ? <img src={appUser.photoURL} alt={appUser.name} className="w-full h-full rounded-3xl object-cover" />
              : getInitials(appUser.name)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold truncate">{appUser.name}</h1>
            <p className="text-sm text-muted-foreground">{appUser.phone}</p>
            <p className="text-xs text-muted-foreground truncate">{appUser.email}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              {appUser.age && <Badge variant="secondary" className="rounded-full text-xs">{appUser.age}y</Badge>}
              {appUser.sex && <Badge variant="secondary" className="rounded-full text-xs capitalize">{appUser.sex}</Badge>}
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="personal" className="w-full">
        <TabsList className="grid grid-cols-3 w-full rounded-2xl h-11 mb-6">
          <TabsTrigger value="personal" className="rounded-xl text-xs sm:text-sm">Personal Details</TabsTrigger>
          <TabsTrigger value="reviews" className="rounded-xl text-xs sm:text-sm">Doctor's Reviews</TabsTrigger>
          <TabsTrigger value="records" className="rounded-xl text-xs sm:text-sm">Health Records</TabsTrigger>
        </TabsList>

        {/* ─── Personal Details ─── */}
        <TabsContent value="personal">
          <Card className="glass rounded-3xl">
            <CardContent className="p-5 space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="font-semibold">My Information</h2>
                {!editMode ? (
                  <Button size="sm" variant="outline" onClick={() => setEditMode(true)} className="gap-2 rounded-xl h-8">
                    <PenLine className="w-3.5 h-3.5" /> Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEditMode(false)} className="rounded-xl h-8">Cancel</Button>
                    <Button size="sm" onClick={handleSave} className="rounded-xl h-8">Save</Button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Full Name</label>
                  {editMode
                    ? <Input className={inputCls} value={editData.name} onChange={(e) => setEditData((d) => ({ ...d, name: e.target.value }))} />
                    : <p className="text-sm font-medium">{appUser.name}</p>}
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Phone</label>
                  {editMode
                    ? <Input className={inputCls} value={editData.phone} onChange={(e) => setEditData((d) => ({ ...d, phone: e.target.value }))} />
                    : <p className="text-sm font-medium">{appUser.phone || "—"}</p>}
                </div>
                <div>
                  <label className="flex items-center gap-1 text-xs text-muted-foreground mb-1">Email <Lock className="w-3 h-3" /></label>
                  <p className="text-sm text-muted-foreground">{appUser.email}</p>
                </div>
                <div>
                  <label className="flex items-center gap-1 text-xs text-muted-foreground mb-1">User ID <Lock className="w-3 h-3" /></label>
                  <p className="text-xs font-mono text-muted-foreground truncate">{appUser.uid}</p>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Age</label>
                  {editMode
                    ? <Input type="number" className={inputCls} value={editData.age} onChange={(e) => setEditData((d) => ({ ...d, age: e.target.value }))} />
                    : <p className="text-sm font-medium">{appUser.age ? `${appUser.age} years` : "—"}</p>}
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Sex</label>
                  {editMode
                    ? (
                      <select className="flex h-10 w-full rounded-xl border border-input bg-background/50 px-3 text-sm"
                        value={editData.sex} onChange={(e) => setEditData((d) => ({ ...d, sex: e.target.value }))}>
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    )
                    : <p className="text-sm font-medium capitalize">{appUser.sex || "—"}</p>}
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Height</label>
                  {editMode
                    ? <Input type="number" className={inputCls} value={editData.height} onChange={(e) => setEditData((d) => ({ ...d, height: e.target.value }))} />
                    : <p className="text-sm font-medium">{appUser.height ? `${appUser.height} cm` : "—"}</p>}
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Weight</label>
                  {editMode
                    ? <Input type="number" className={inputCls} value={editData.weight} onChange={(e) => setEditData((d) => ({ ...d, weight: e.target.value }))} />
                    : <p className="text-sm font-medium">{appUser.weight ? `${appUser.weight} kg` : "—"}</p>}
                </div>
              </div>

              <p className="text-xs text-muted-foreground flex items-center gap-1 pt-2 border-t border-border/50">
                <Info className="w-3 h-3" />
                Member since {format(new Date(appUser.createdAt), "MMMM d, yyyy")}
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Doctor's Reviews (read-only) ─── */}
        <TabsContent value="reviews">
          {reviews.length === 0 ? (
            <Card className="glass rounded-3xl border-dashed">
              <CardContent className="p-12 text-center text-muted-foreground">
                <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No reviews from doctors yet.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {reviews.map((review, i) => (
                <motion.div key={review.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="glass rounded-3xl">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <span className="text-sm font-semibold text-primary">{review.createdByName}</span>
                          <p className="text-xs text-muted-foreground">{format(new Date(review.createdAt), "MMM d, yyyy • h:mm a")}</p>
                        </div>
                        {review.editLog && review.editLog.length > 0 && (
                          <Badge variant="secondary" className="text-xs rounded-full">Edited</Badge>
                        )}
                      </div>
                      {review.text && <p className="text-sm leading-relaxed mb-3">{review.text}</p>}
                      {review.imageUrl && (
                        <img src={review.imageUrl} alt="Review attachment" className="w-full max-h-64 object-cover rounded-2xl mb-3" />
                      )}
                      {review.audioUrl && (
                        <div className="flex items-center gap-2 p-3 rounded-2xl bg-muted/30">
                          <Volume2 className="w-4 h-4 text-primary flex-shrink-0" />
                          <audio src={review.audioUrl} controls className="flex-1 h-8" />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ─── Health Records ─── */}
        <TabsContent value="records">
          <div className="flex justify-end mb-4">
            <Button onClick={() => setShowRecord(true)} className="gap-2 rounded-xl h-10">
              <Plus className="w-4 h-4" /> Add Record
            </Button>
          </div>

          {records.length === 0 ? (
            <Card className="glass rounded-3xl border-dashed">
              <CardContent className="p-12 text-center text-muted-foreground">
                <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p>No health records yet. Start tracking your health!</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {records.map((record, i) => (
                <motion.div key={record.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <Card className="glass rounded-2xl">
                    <CardContent className="p-4 flex items-center gap-4">
                      <Badge className={`rounded-xl border text-xs px-2.5 py-1 font-semibold flex-shrink-0 ${TYPE_COLORS[record.type] ?? ""}`}>
                        {record.type}
                      </Badge>
                      <div className="flex-1 min-w-0">
                        <RecordValue record={record} />
                        {record.notes && <p className="text-xs text-muted-foreground mt-0.5 truncate">{record.notes}</p>}
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {format(new Date(record.measuredAt || record.createdAt), "MMM d, yyyy")}
                          {record.editLog && record.editLog.length > 0 && " · Edited"}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <HealthRecordForm
        open={showRecord}
        onClose={() => setShowRecord(false)}
        patientId={appUser.uid}
        currentUser={appUser}
      />
    </DashboardLayout>
  );
}
