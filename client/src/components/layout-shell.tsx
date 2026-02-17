import { ReactNode } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Wallet,
  CreditCard,
  LogOut,
  Menu,
  Sparkles,
} from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

export function LayoutShell({ children }: { children: ReactNode }) {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const NavContent = () => (
    <div className="flex flex-col h-full gap-4">
      <div className="flex items-center gap-3 px-2 mb-8">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-primary/20">
          ₹
        </div>
        <div>
          <h1 className="font-display font-bold text-ml">
            Smart Expense Tracker
          </h1>
          <p className="text-xs text-muted-foreground font-medium">
            Manage your wealth
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-2">
        <NavLink
          href="/"
          active={location === "/"}
          icon={<LayoutDashboard className="w-5 h-5" />}
          label="Dashboard"
        />
        <NavLink
          href="/incomes"
          active={location === "/incomes"}
          icon={<Wallet className="w-5 h-5" />}
          label="Incomes"
        />
        <NavLink
          href="/expenses"
          active={location === "/expenses"}
          icon={<CreditCard className="w-5 h-5" />}
          label="Expenses"
        />
      </nav>
      <nav>
        <NavLink
          href="/expense-prediction"
          active={location === "/expense-prediction"}
          icon={<Sparkles className="w-5 h-5" />}
          label="Predict Expenses"
        />
      </nav>

      <div className="mt-auto border-t border-border pt-6 space-y-4">
        <div className="flex items-center gap-3 px-4 py-3 bg-muted/50 rounded-xl border border-border/50">
          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
            {user?.username.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">
              {user?.email}
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          className="w-full justify-start text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-72 flex-col fixed inset-y-0 z-50 bg-white border-r border-border/50 p-6 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.05)]">
        <NavContent />
      </aside>

      {/* Mobile Sidebar */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-border/50 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white font-bold shadow-md">
            $
          </div>
          <span className="font-display font-bold text-lg">SmartTracker</span>
        </div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-80 p-6">
            <NavContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Content */}
      <main className="flex-1 md:ml-72 p-4 pt-20 md:p-8 min-h-screen">
        <div className="max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {children}
        </div>
      </main>
    </div>
  );
}

function NavLink({
  href,
  active,
  icon,
  label,
}: {
  href: string;
  active: boolean;
  icon: ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={`
        flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
        ${
          active
            ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 font-medium"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        }
      `}
    >
      <span
        className={
          active
            ? ""
            : "group-hover:scale-110 transition-transform duration-200"
        }
      >
        {icon}
      </span>
      {label}
    </Link>
  );
}
