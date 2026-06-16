import { useAuth } from "@/contexts/AuthContext";
import { AuthLayout } from "@/components/layout/AuthLayout";
import { Button } from "@/components/ui/button";
import { FcGoogle } from "react-icons/fc";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function Login() {
  const { signInWithGoogle, firebaseUser, appUser, loading } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  // Redirect authenticated users to their home page
  useEffect(() => {
    if (loading) return;
    if (!firebaseUser || !appUser) return;
    if (appUser.status !== "approved") {
      setLocation("/pending");
      return;
    }
    if (appUser.role === "admin" || appUser.role === "doctor") {
      setLocation("/dashboard");
    } else {
      setLocation("/patient/dashboard");
    }
  }, [loading, firebaseUser, appUser, setLocation]);

  const handleSignIn = async () => {
    try {
      setIsLoading(true);
      await signInWithGoogle();
      // onAuthStateChanged will trigger the redirect useEffect above
    } catch (err: any) {
      toast({
        title: "Sign in failed",
        description: err.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-foreground mb-2">Welcome to Healthify</h1>
        <p className="text-muted-foreground text-sm">
          Secure, modern clinical health tracking for patients and providers.
        </p>
      </div>

      <Button 
        className="w-full h-12 rounded-xl shadow-md text-base gap-3" 
        variant="outline"
        onClick={handleSignIn}
        disabled={isLoading}
      >
        {isLoading ? (
          <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
        ) : (
          <FcGoogle className="w-6 h-6" />
        )}
        Continue with Google
      </Button>
    </AuthLayout>
  );
}
