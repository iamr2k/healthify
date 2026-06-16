import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { subscribeToPendingUsers, subscribeToPatients, approveUser, rejectUser } from "@/lib/firestore";
import type { AppUser } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Clock, Check, X, ShieldAlert } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function DoctorDashboard() {
  const { appUser } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const isAdmin = appUser?.role === "admin";

  const [pendingUsers, setPendingUsers] = useState<AppUser[]>([]);
  const [patients, setPatients] = useState<AppUser[]>([]);

  useEffect(() => {
    const unsubPending = subscribeToPendingUsers(setPendingUsers);
    const unsubPatients = subscribeToPatients(setPatients);
    
    // In a real app we might fetch all records for a clinic. Here we just fetch patients and we could fetch their records.
    // For simplicity, we just use patients count.

    return () => {
      unsubPending();
      unsubPatients();
    };
  }, []);

  const handleApprove = async (uid: string, role: "patient" | "doctor") => {
    if (!appUser) return;
    try {
      await approveUser(uid, role, appUser.uid, appUser.name);
      toast({ title: "User approved successfully" });
    } catch (err: any) {
      toast({ title: "Error approving user", description: err.message, variant: "destructive" });
    }
  };

  const handleReject = async (uid: string) => {
    if (!appUser) return;
    try {
      await rejectUser(uid, appUser.uid, appUser.name);
      toast({ title: "User rejected" });
    } catch (err: any) {
      toast({ title: "Error rejecting user", description: err.message, variant: "destructive" });
    }
  };

  return (
    <DashboardLayout title="Dashboard">
      <div className="grid gap-4 md:grid-cols-3 mb-8">
        <Card className="glass cursor-pointer hover:bg-muted/30 transition-all" onClick={() => setLocation("/patients")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{patients.length}</div>
          </CardContent>
        </Card>

        {isAdmin && (
          <Card className="glass cursor-pointer hover:bg-muted/30 transition-all" onClick={() => setLocation("/team")}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
              <Clock className="w-4 h-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pendingUsers.length}</div>
            </CardContent>
          </Card>
        )}
      </div>

      {isAdmin && pendingUsers.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-primary" />
            Pending Approvals
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {pendingUsers.map(user => (
              <Card key={user.uid} className="glass">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{user.name}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <p className="text-xs text-muted-foreground">Joined {format(new Date(user.createdAt), "MMM d, yyyy")}</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleApprove(user.uid, "patient")} className="bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-500/20">
                      Patient
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleApprove(user.uid, "doctor")} className="bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border-blue-500/20">
                      Doctor
                    </Button>
                    <Button size="icon" variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => handleReject(user.uid)}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
