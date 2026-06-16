import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { getDoctors, getUser, updateUser } from "@/lib/firestore";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { AppUser } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Search, UserPlus, Users, Mail } from "lucide-react";
import { motion } from "framer-motion";

function getInitials(name: string) {
  return name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2);
}

export default function Team() {
  const { appUser } = useAuth();
  const { toast } = useToast();
  const [doctors, setDoctors] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [searchEmail, setSearchEmail] = useState("");
  const [foundUser, setFoundUser] = useState<AppUser | null>(null);
  const [searching, setSearching] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const loadDoctors = async () => {
    const docs = await getDoctors();
    setDoctors(docs);
    setLoading(false);
  };

  useEffect(() => { loadDoctors(); }, []);

  const handleSearch = async () => {
    if (!searchEmail.trim()) return;
    setSearching(true);
    setFoundUser(null);
    try {
      const q = query(collection(db, "users"), where("email", "==", searchEmail.trim()));
      const snap = await getDocs(q);
      if (snap.empty) {
        const q2 = query(collection(db, "users"), where("name", ">=", searchEmail.trim()), where("name", "<=", searchEmail.trim() + "\uf8ff"));
        const snap2 = await getDocs(q2);
        if (!snap2.empty) {
          setFoundUser(snap2.docs[0].data() as AppUser);
        } else {
          toast({ title: "No user found with that email or name" });
        }
      } else {
        setFoundUser(snap.docs[0].data() as AppUser);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error";
      toast({ title: "Search failed", description: msg, variant: "destructive" });
    } finally {
      setSearching(false);
    }
  };

  const handleAssign = async () => {
    if (!foundUser || !appUser) return;
    setAssigning(true);
    try {
      await updateUser(foundUser.uid, { role: "doctor", status: "approved" }, appUser.uid, appUser.name);
      toast({ title: `${foundUser.name} is now a doctor` });
      setShowAdd(false);
      setFoundUser(null);
      setSearchEmail("");
      loadDoctors();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error";
      toast({ title: "Error assigning role", description: msg, variant: "destructive" });
    } finally {
      setAssigning(false);
    }
  };

  return (
    <DashboardLayout title="Team">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Users className="w-4 h-4" />
          <span className="text-sm">{doctors.length} doctor{doctors.length !== 1 ? "s" : ""}</span>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gap-2 rounded-xl h-10">
          <UserPlus className="w-4 h-4" /> Add Doctor
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}
        </div>
      ) : doctors.length === 0 ? (
        <Card className="glass rounded-3xl border-dashed">
          <CardContent className="p-12 text-center text-muted-foreground">
            <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>No doctors on the team yet.</p>
            <p className="text-sm mt-1">Add a doctor to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {doctors.map((doctor, i) => (
            <motion.div key={doctor.uid} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="glass rounded-2xl">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold flex-shrink-0">
                    {doctor.photoURL
                      ? <img src={doctor.photoURL} alt={doctor.name} className="w-full h-full rounded-2xl object-cover" />
                      : getInitials(doctor.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{doctor.name}</p>
                    <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                      <Mail className="w-3 h-3 flex-shrink-0" />
                      {doctor.email || "No email"}
                    </p>
                  </div>
                  <Badge className={`rounded-full text-xs ${doctor.role === "admin" ? "bg-violet-500/10 text-violet-500 border-violet-500/20" : "bg-cyan-500/10 text-cyan-500 border-cyan-500/20"} border`}>
                    {doctor.role}
                  </Badge>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={showAdd} onOpenChange={(v) => { if (!v) { setShowAdd(false); setFoundUser(null); setSearchEmail(""); } }}>
        <DialogContent className="glass rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Doctor</DialogTitle>
            <DialogDescription>Search for a user by email or name to assign as a doctor.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Email or name..."
                  value={searchEmail}
                  onChange={(e) => setSearchEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-9 rounded-xl bg-background/50"
                />
              </div>
              <Button onClick={handleSearch} disabled={searching} className="rounded-xl shrink-0">
                {searching ? "..." : "Search"}
              </Button>
            </div>

            {foundUser && (
              <Card className="glass rounded-2xl">
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
                    {getInitials(foundUser.name)}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{foundUser.name}</p>
                    <p className="text-xs text-muted-foreground">{foundUser.email}</p>
                    <Badge variant="secondary" className="text-xs mt-1 rounded-full capitalize">{foundUser.role}</Badge>
                  </div>
                  {foundUser.role !== "doctor" && foundUser.role !== "admin" && (
                    <Button size="sm" onClick={handleAssign} disabled={assigning} className="rounded-xl">
                      {assigning ? "..." : "Assign"}
                    </Button>
                  )}
                  {(foundUser.role === "doctor" || foundUser.role === "admin") && (
                    <Badge className="rounded-xl bg-green-500/10 text-green-600 border-green-500/20 border">Already a doctor</Badge>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
