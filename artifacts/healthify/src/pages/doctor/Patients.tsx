import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { subscribeToPatients } from "@/lib/firestore";
import type { AppUser } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, UserPlus, Phone, Calendar, ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import CreatePatientDialog from "@/components/doctor/CreatePatientDialog";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

function AvatarInitials({ name }: { name: string }) {
  const colors = [
    "from-cyan-500 to-blue-500",
    "from-violet-500 to-purple-500",
    "from-emerald-500 to-teal-500",
    "from-rose-500 to-pink-500",
    "from-amber-500 to-orange-500",
  ];
  const idx = name.charCodeAt(0) % colors.length;
  return (
    <div
      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${colors[idx]} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}
    >
      {getInitials(name)}
    </div>
  );
}

export default function Patients() {
  const { appUser } = useAuth();
  const [, setLocation] = useLocation();
  const [patients, setPatients] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    const unsub = subscribeToPatients((pts) => {
      setPatients(pts);
      setLoading(false);
    });
    return unsub;
  }, []);

  const filtered = patients.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.phone.includes(search) ||
      p.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout title="Patients">
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            data-testid="input-patient-search"
            placeholder="Search by name, phone or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-11 rounded-xl bg-background/50"
          />
        </div>
        {appUser?.role === "admin" && (
          <Button
            data-testid="button-create-patient"
            onClick={() => setShowCreate(true)}
            className="h-11 rounded-xl gap-2 shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            New Patient
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Search className="w-12 h-12 mb-3 opacity-30" />
          <p className="text-lg font-medium">No patients found</p>
          <p className="text-sm">
            {search ? "Try a different search term" : "Add a patient to get started"}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((patient, i) => (
            <motion.div
              key={patient.uid}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Card
                data-testid={`card-patient-${patient.uid}`}
                className="glass cursor-pointer hover:bg-muted/30 transition-all"
                onClick={() => setLocation(`/patients/${patient.uid}`)}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <AvatarInitials name={patient.name} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{patient.name}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Phone className="w-3 h-3" />
                        {patient.phone}
                      </span>
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="w-3 h-3" />
                        {format(new Date(patient.createdAt), "MMM d, yyyy")}
                      </span>
                      {patient.age && (
                        <Badge variant="secondary" className="text-xs rounded-full h-5 px-2">
                          {patient.age}y
                        </Badge>
                      )}
                      {patient.sex && (
                        <Badge variant="secondary" className="text-xs rounded-full h-5 px-2 capitalize">
                          {patient.sex}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {appUser && (
        <CreatePatientDialog
          open={showCreate}
          onClose={() => setShowCreate(false)}
          currentUser={appUser}
        />
      )}
    </DashboardLayout>
  );
}
