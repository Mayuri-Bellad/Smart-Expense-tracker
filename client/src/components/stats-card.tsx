import { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: string;
  trendUp?: boolean;
  className?: string;
  gradient?: string;
}

export function StatsCard({ title, value, icon, className, gradient }: StatsCardProps) {
  return (
    <Card className={cn(
      "border-none shadow-xl transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 overflow-hidden relative group", 
      className
    )}>
      {/* Background Gradient/Mesh */}
      <div className={cn("absolute inset-0 opacity-10 transition-opacity group-hover:opacity-20", gradient)} />
      
      <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
        <CardTitle className="text-sm font-medium text-muted-foreground font-body uppercase tracking-wider">
          {title}
        </CardTitle>
        <div className="h-10 w-10 rounded-xl bg-background/50 backdrop-blur-sm flex items-center justify-center shadow-sm">
          {icon}
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="text-3xl font-bold font-display tracking-tight text-foreground">
          {value}
        </div>
      </CardContent>
    </Card>
  );
}
