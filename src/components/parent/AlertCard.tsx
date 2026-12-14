import { AlertTriangle, Clock, TrendingDown, BookX, Activity, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { type ChildAlert, alertDescription, alertLabel } from "@/hooks/useParent";

const iconMap: Record<string, any> = {
  inactivity: Clock,
  exam_risk: TrendingDown,
  weak_subject: BookX,
  streak_broken: Activity,
  low_engagement: AlertTriangle,
};

const severityClass: Record<string, string> = {
  info: "bg-blue-500/10 text-blue-600 border-blue-500/30",
  warn: "bg-accent/10 text-accent border-accent/30",
  critical: "bg-destructive/10 text-destructive border-destructive/40",
};

const AlertCard = ({ alert, onMarkRead }: { alert: ChildAlert; onMarkRead: (id: string) => void }) => {
  const Icon = iconMap[alert.type] ?? AlertTriangle;
  const unread = !alert.read_at;

  return (
    <div className={`flex items-start gap-3 p-4 rounded-lg border ${unread ? "bg-card shadow-card" : "bg-muted/40 opacity-70"}`}>
      <div className={`h-10 w-10 rounded-lg flex items-center justify-center shrink-0 ${severityClass[alert.severity]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-sm">{alert.child_name}</p>
          <Badge variant="outline" className="text-xs">{alertLabel(alert.type)}</Badge>
          {alert.severity === "critical" && <Badge variant="destructive" className="text-xs">Critique</Badge>}
        </div>
        <p className="text-sm text-muted-foreground mt-1">{alertDescription(alert)}</p>
        <p className="text-xs text-muted-foreground/70 mt-1">
          {new Date(alert.created_at).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
      {unread && (
        <Button size="sm" variant="ghost" onClick={() => onMarkRead(alert.id)} title="Marquer comme lu">
          <CheckCircle2 className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};

export default AlertCard;
