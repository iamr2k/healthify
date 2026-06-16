import { useAuth } from "@/contexts/AuthContext";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Clock, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { useEffect } from "react";

export default function Pending() {
  const { appUser, signOut, firebaseUser, loading } = useAuth();
  const [, setLocation] = useLocation();

  // If user is signed out, redirect to login
  useEffect(() => {
    if (loading) return;
    if (!firebaseUser) {
      setLocation("/login");
    }
  }, [loading, firebaseUser, setLocation]);

  const handleSignOut = async () => {
    await signOut();
    setLocation("/login");
  };

  return (
    <AuthLayout>
      <div className="text-center flex flex-col items-center py-6">
        <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center mb-6">
          <Clock className="w-10 h-10 text-primary animate-pulse" />
        </div>
        
        <h1 className="text-2xl font-bold tracking-tight mb-3">Almost there, {appUser?.name?.split(' ')[0]}</h1>
        <p className="text-muted-foreground text-center mb-8">
          Your account is currently pending admin approval. We'll notify you once a clinic administrator has reviewed your profile.
        </p>

        <Button variant="outline" className="w-full h-11 rounded-xl gap-2" onClick={handleSignOut}>
          <LogOut className="w-4 h-4" />
          Sign out
        </Button>
      </div>
    </AuthLayout>
  );
}
