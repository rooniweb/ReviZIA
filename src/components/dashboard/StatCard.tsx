import { ReactNode } from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: { value: string; positive: boolean };
  accent?: "primary" | "gold" | "blue" | "green";
}

const accentStyles = {
  primary: "bg-primary/10 text-primary",
  gold: "bg-accent/20 text-accent-foreground",
  blue: "bg-blue-accent/10 text-blue-accent",
  green: "bg-green-light/10 text-green-light",
};

const StatCard = ({ title, value, subtitle, icon, trend, accent = "primary" }: StatCardProps) => (
  <div className="bg-card rounded-xl border p-6 shadow-card hover:shadow-card-hover transition-shadow">
    <div className="flex items-start justify-between mb-4">
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center ${accentStyles[accent]}`}>
        {icon}
      </div>
      {trend && (
        <span className={`text-xs font-medium px-2 py-1 rounded-full ${
          trend.positive ? "bg-green-light/10 text-green-light" : "bg-destructive/10 text-destructive"
        }`}>
          {trend.positive ? "↑" : "↓"} {trend.value}
        </span>
      )}
    </div>
    <p className="text-sm text-muted-foreground mb-1">{title}</p>
    <p className="text-2xl font-display font-bold">{value}</p>
    {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
  </div>
);

export default StatCard;
