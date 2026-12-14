import { useMemo } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import StatCard from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, Users, Trophy, Target, RefreshCw, Loader2, Mail } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import LinkChildDialog from "@/components/parent/LinkChildDialog";
import AlertCard from "@/components/parent/AlertCard";
import {
  useParentChildren, useParentAlerts, useComputeAlerts,
  useMarkAlertRead, useAlertsRealtime,
} from "@/hooks/useParent";

const ParentDashboard = () => {
  const { user } = useAuth();
  useAlertsRealtime(user?.id);

  const { data: children, isLoading: lc } = useParentChildren();
  const { data: alerts } = useParentAlerts();
  const compute = useComputeAlerts();
  const markRead = useMarkAlertRead();

  const unreadCount = useMemo(() => (alerts ?? []).filter(a => !a.read_at).length, [alerts]);
  const critical = useMemo(() => (alerts ?? []).filter(a => a.severity === "critical" && !a.read_at).length, [alerts]);
  const accepted = (children ?? []).filter(c => c.status === "accepted");
  const pending = (children ?? []).filter(c => c.status === "pending");

  return (
    <DashboardLayout role="parent">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h2 className="font-display font-bold text-2xl">Espace Parent</h2>
          <p className="text-sm text-muted-foreground">Suivez la progression et recevez des alertes sur vos enfants.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => compute.mutate()} disabled={compute.isPending}>
            {compute.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
            Actualiser les alertes
          </Button>
          <LinkChildDialog />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Enfants suivis" value={lc ? "…" : accepted.length.toString()} icon={<Users className="h-5 w-5" />} accent="primary" />
        <StatCard title="Alertes non lues" value={unreadCount.toString()} icon={<Bell className="h-5 w-5" />} accent="gold" subtitle={`${critical} critique(s)`} />
        <StatCard title="XP total cumulé" value={accepted.reduce((s, c) => s + c.total_xp, 0).toLocaleString()} icon={<Trophy className="h-5 w-5" />} accent="green" />
        <StatCard title="Moy. générale (14j)" value={accepted.length ? `${Math.round(accepted.reduce((s,c)=>s+c.avg_score,0)/accepted.length)}%` : "—"} icon={<Target className="h-5 w-5" />} accent="blue" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Children list */}
        <div className="lg:col-span-1 bg-card rounded-xl border p-6 shadow-card">
          <h3 className="font-display font-semibold text-lg mb-4">Mes enfants</h3>
          {accepted.length === 0 && pending.length === 0 && (
            <div className="text-center py-8 text-sm text-muted-foreground">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-30" />
              Aucun enfant lié.<br />Ajoutez-en un avec son code à 6 caractères.
            </div>
          )}
          <div className="space-y-3">
            {accepted.map(c => (
              <div key={c.child_id} className="p-3 rounded-lg bg-secondary">
                <div className="flex items-center justify-between mb-1">
                  <p className="font-medium text-sm">{c.display_name}</p>
                  {c.unread_alerts > 0 && (
                    <Badge variant="destructive" className="text-xs">{c.unread_alerts}</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mb-2">{c.school || "—"}</p>
                <div className="flex gap-4 text-xs">
                  <span><Trophy className="inline h-3 w-3 mr-1" />{c.total_xp.toLocaleString()} XP</span>
                  <span><Target className="inline h-3 w-3 mr-1" />{c.avg_score}%</span>
                </div>
              </div>
            ))}
            {pending.map(c => (
              <div key={c.child_id} className="p-3 rounded-lg border border-dashed">
                <p className="text-sm font-medium">{c.display_name}</p>
                <p className="text-xs text-muted-foreground">En attente d'acceptation par l'élève…</p>
              </div>
            ))}
          </div>
        </div>

        {/* Alerts feed */}
        <div className="lg:col-span-2 bg-card rounded-xl border p-6 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display font-semibold text-lg flex items-center gap-2">
              <Bell className="h-5 w-5" /> Alertes
              {unreadCount > 0 && <Badge variant="destructive">{unreadCount}</Badge>}
            </h3>
            <Button size="sm" variant="ghost" asChild>
              <a href="mailto:?subject=Suivi%20de%20mon%20enfant%20sur%20R%C3%A9viZIA">
                <Mail className="h-4 w-4 mr-2" /> Contacter le professeur
              </a>
            </Button>
          </div>
          {(alerts ?? []).length === 0 ? (
            <div className="text-center py-12 text-sm text-muted-foreground">
              <Bell className="h-10 w-10 mx-auto mb-3 opacity-30" />
              Aucune alerte pour le moment.
              <br />
              {accepted.length > 0 && (
                <Button size="sm" variant="link" onClick={() => compute.mutate()} disabled={compute.isPending}>
                  Lancer une analyse maintenant
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {(alerts ?? []).map(a => (
                <AlertCard key={a.id} alert={a} onMarkRead={(id) => markRead.mutate(id)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ParentDashboard;
