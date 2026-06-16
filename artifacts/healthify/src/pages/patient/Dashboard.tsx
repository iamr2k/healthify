import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "wouter";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { subscribeToHealthRecords, subscribeToReviews } from "@/lib/firestore";
import type { HealthRecord, DoctorReview } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, FileText } from "lucide-react";
import { format } from "date-fns";

export default function PatientDashboard() {
  const { appUser } = useAuth();
  const [, setLocation] = useLocation();
  
  const [records, setRecords] = useState<HealthRecord[]>([]);
  const [reviews, setReviews] = useState<DoctorReview[]>([]);

  useEffect(() => {
    if (!appUser) return;
    const unsubRecords = subscribeToHealthRecords(appUser.uid, setRecords);
    const unsubReviews = subscribeToReviews(appUser.uid, setReviews);

    return () => {
      unsubRecords();
      unsubReviews();
    };
  }, [appUser]);

  const latestReview = reviews[0];

  return (
    <DashboardLayout title="My Dashboard">
      <div className="grid gap-4 md:grid-cols-2 mb-8">
        <Card className="glass cursor-pointer hover:bg-muted/30 transition-all" onClick={() => setLocation("/patient/profile")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Health Records</CardTitle>
            <Activity className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{records.length}</div>
            <p className="text-xs text-muted-foreground">Total records</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <h2 className="text-lg font-semibold mb-4">Latest Doctor Review</h2>
          {latestReview ? (
            <Card className="glass">
              <CardContent className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <span className="font-medium text-primary">Dr. {latestReview.createdByName}</span>
                  <span className="text-xs text-muted-foreground">{format(new Date(latestReview.createdAt), "MMM d, yyyy")}</span>
                </div>
                {latestReview.text && <p className="text-sm">{latestReview.text}</p>}
                {!latestReview.text && latestReview.audioUrl && <p className="text-sm italic">Audio note</p>}
              </CardContent>
            </Card>
          ) : (
            <Card className="glass border-dashed bg-muted/20">
              <CardContent className="p-8 text-center text-muted-foreground">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No reviews yet.</p>
              </CardContent>
            </Card>
          )}
        </div>

        <div>
          <h2 className="text-lg font-semibold mb-4">Recent Records</h2>
          {records.length > 0 ? (
            <div className="space-y-3">
              {records.slice(0, 5).map(record => (
                <Card key={record.id} className="glass">
                  <CardContent className="p-4 flex justify-between items-center">
                    <div>
                      <span className="font-semibold">{record.type}</span>
                      <p className="text-xs text-muted-foreground">{format(new Date(record.measuredAt || record.createdAt), "MMM d, yyyy")}</p>
                    </div>
                    <div className="text-right">
                      {record.type === 'BP' && <span className="text-sm font-medium">{record.systolic}/{record.diastolic} mmHg</span>}
                      {record.type === 'SUGAR' && <span className="text-sm font-medium">{record.sugarLevel} {record.sugarUnit}</span>}
                      {record.type === 'WEIGHT' && <span className="text-sm font-medium">{record.weight} {record.weightUnit}</span>}
                      {record.type === 'HEIGHT' && <span className="text-sm font-medium">{record.height} {record.heightUnit}</span>}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="glass border-dashed bg-muted/20">
              <CardContent className="p-8 text-center text-muted-foreground">
                <Activity className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No records found.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
