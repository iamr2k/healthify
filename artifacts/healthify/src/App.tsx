import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import NotFound from "@/pages/not-found";
import { Spinner } from "@/components/ui/spinner";

// Auth pages
import Login from "@/pages/auth/Login";
import Onboarding from "@/pages/auth/Onboarding";
import Pending from "@/pages/auth/Pending";

// Doctor / Admin pages
import DoctorDashboard from "@/pages/doctor/Dashboard";
import Patients from "@/pages/doctor/Patients";
import PatientDetail from "@/pages/doctor/PatientDetail";
import Team from "@/pages/doctor/Team";

// Patient pages
import PatientDashboard from "@/pages/patient/Dashboard";
import PatientProfile from "@/pages/patient/Profile";

const queryClient = new QueryClient();

function ProtectedRoute({
  component: Component,
  allowedRoles,
  requireApproved = true,
}: {
  component: React.ComponentType;
  allowedRoles?: string[];
  requireApproved?: boolean;
}) {
  const { appUser, firebaseUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    );
  }

  if (!firebaseUser) return <Redirect to="/login" />;
  if (!appUser) return <Redirect to="/onboarding" />;

  if (requireApproved && appUser.status !== "approved") {
    if (appUser.status === "rejected") {
      return (
        <div className="flex h-screen w-screen items-center justify-center text-destructive">
          Account rejected. Please contact support.
        </div>
      );
    }
    return <Redirect to="/pending" />;
  }

  if (allowedRoles && !allowedRoles.includes(appUser.role)) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function HomeRedirect() {
  const { appUser, firebaseUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Spinner className="w-8 h-8" />
      </div>
    );
  }
  if (!firebaseUser) return <Redirect to="/login" />;
  if (!appUser) return <Redirect to="/onboarding" />;
  if (appUser.status !== "approved") return <Redirect to="/pending" />;

  if (appUser.role === "admin" || appUser.role === "doctor") {
    return <Redirect to="/dashboard" />;
  }
  return <Redirect to="/patient/dashboard" />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomeRedirect} />
      <Route path="/login" component={Login} />
      <Route path="/onboarding" component={Onboarding} />
      <Route path="/pending" component={Pending} />

      {/* Doctor / Admin routes */}
      <Route path="/dashboard">
        {() => <ProtectedRoute component={DoctorDashboard} allowedRoles={["admin", "doctor"]} />}
      </Route>
      <Route path="/patients">
        {() => <ProtectedRoute component={Patients} allowedRoles={["admin", "doctor"]} />}
      </Route>
      <Route path="/patients/:id">
        {() => <ProtectedRoute component={PatientDetail} allowedRoles={["admin", "doctor"]} />}
      </Route>
      <Route path="/team">
        {() => <ProtectedRoute component={Team} allowedRoles={["admin"]} />}
      </Route>

      {/* Patient routes */}
      <Route path="/patient/dashboard">
        {() => <ProtectedRoute component={PatientDashboard} allowedRoles={["patient"]} />}
      </Route>
      <Route path="/patient/profile">
        {() => <ProtectedRoute component={PatientProfile} allowedRoles={["patient"]} />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark">
        <AuthProvider>
          <TooltipProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
