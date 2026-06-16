import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Menu, 
  X, 
  LayoutDashboard, 
  Users, 
  Settings, 
  LogOut, 
  Activity,
  UserCircle
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

interface DashboardLayoutProps {
  children: ReactNode;
  title?: string;
}

export function DashboardLayout({ children, title }: DashboardLayoutProps) {
  const [location] = useLocation();
  const { appUser, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isDoctor = appUser?.role === "admin" || appUser?.role === "doctor";
  const isAdmin = appUser?.role === "admin";

  const navigation = isDoctor ? [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Patients", href: "/patients", icon: Users },
    ...(isAdmin ? [{ name: "Team", href: "/team", icon: Settings }] : []),
  ] : [
    { name: "Dashboard", href: "/patient/dashboard", icon: LayoutDashboard },
    { name: "My Profile", href: "/patient/profile", icon: UserCircle },
  ];

  return (
    <div className="min-h-[100dvh] bg-background w-full flex flex-col md:flex-row relative">
      <div className="aurora-bg opacity-30 dark:opacity-10 fixed inset-0 pointer-events-none" />

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 glass border-r border-border fixed h-[100dvh] z-40">
        <div className="p-6 flex items-center gap-3">
          <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center text-primary-foreground shadow-sm">
            <Activity className="w-5 h-5" />
          </div>
          <span className="font-semibold text-lg tracking-tight">Healthify</span>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-2">
          {navigation.map((item) => {
            const isActive = location === item.href || location.startsWith(item.href + "/");
            return (
              <Link key={item.name} href={item.href}>
                <span className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                  isActive 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 font-medium" 
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                }`}>
                  <item.icon className="w-5 h-5" />
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border/50">
          <div className="flex items-center justify-between mb-4 px-2">
            <div className="flex flex-col">
              <span className="text-sm font-medium">{appUser?.name}</span>
              <span className="text-xs text-muted-foreground capitalize">{appUser?.role}</span>
            </div>
            <ThemeToggle />
          </div>
          <Button variant="outline" className="w-full justify-start gap-2 rounded-xl" onClick={() => signOut()}>
            <LogOut className="w-4 h-4" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden glass border-b border-border sticky top-0 z-50 flex items-center justify-between px-4 h-16">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
            <Activity className="w-5 h-5" />
          </div>
          <span className="font-semibold">{title || "Healthify"}</span>
        </div>
        
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="ghost" size="icon" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="rounded-full">
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>
      </header>

      {/* Mobile Navigation Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden fixed inset-0 z-40 bg-background/80 backdrop-blur-xl pt-16"
          >
            <nav className="p-4 space-y-2">
              {navigation.map((item) => {
                const isActive = location === item.href || location.startsWith(item.href + "/");
                return (
                  <Link key={item.name} href={item.href}>
                    <span 
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all cursor-pointer ${
                        isActive 
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 font-medium" 
                          : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      {item.name}
                    </span>
                  </Link>
                );
              })}
              <div className="pt-4 border-t border-border mt-4">
                 <Button variant="outline" className="w-full justify-start gap-2 rounded-xl h-12" onClick={() => signOut()}>
                  <LogOut className="w-5 h-5" />
                  Sign out
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 relative z-10 flex flex-col min-h-[calc(100dvh-4rem)] md:min-h-[100dvh]">
        {title && (
          <div className="hidden md:block px-8 py-6 pb-2 border-b border-border/50 sticky top-0 bg-background/80 backdrop-blur-sm z-30">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          </div>
        )}
        <div className="flex-1 p-4 md:p-8 w-full max-w-7xl mx-auto overflow-x-hidden">
          {children}
        </div>
      </main>

      {/* Patient Mobile Bottom Nav (Optional, maybe prefer header menu for consistency, but keeping option open. We'll stick to header menu for both for now to keep it clean) */}
    </div>
  );
}
