import { Crown, Trophy } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export interface StudentDemo {
  name: string;
  level: string;
  school: string;
  teacher: string;
  country: string;
  xp: number;
  rank: number;
}

export const DEMO_STUDENT: StudentDemo = {
  name: "Awa Diallo",
  level: "Terminale S2 A",
  school: "Lycée Sergent Malamine Camara",
  teacher: "Mme DIOUF (SVT)",
  country: "🇸🇳 Sénégal",
  xp: 2840,
  rank: 12,
};

const StudentBadge = ({ s = DEMO_STUDENT, compact = false }: { s?: StudentDemo; compact?: boolean }) => {
  const initials = s.name.split(" ").map((p) => p[0]).join("").slice(0, 2);
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 bg-card/80 backdrop-blur border rounded-full pl-1 pr-2.5 py-0.5 text-[11px] hover:border-accent transition-colors"
          >
            <span className="h-6 w-6 rounded-full bg-gradient-gold flex items-center justify-center text-[10px] font-bold text-foreground shrink-0">
              {initials}
            </span>
            {!compact && (
              <span className="hidden sm:flex items-center gap-2 leading-none">
                <span className="inline-flex items-center gap-0.5 text-accent font-semibold">
                  <Trophy className="h-3 w-3" />{s.xp}
                </span>
                <span className="text-muted-foreground/50">·</span>
                <span className="inline-flex items-center gap-0.5 text-primary font-semibold">
                  <Crown className="h-3 w-3" />#{s.rank}
                </span>
              </span>
            )}
          </button>
        </TooltipTrigger>
        <TooltipContent side="bottom" align="end" className="max-w-xs">
          <div className="space-y-0.5 text-xs">
            <div className="font-bold text-sm">{s.name}</div>
            <div className="text-muted-foreground">{s.country}</div>
            <div><span className="text-muted-foreground">Classe : </span>{s.level}</div>
            <div><span className="text-muted-foreground">École : </span>{s.school}</div>
            <div><span className="text-muted-foreground">Prof : </span>{s.teacher}</div>
            <div className="pt-1 mt-1 border-t flex gap-3">
              <span className="inline-flex items-center gap-1 text-accent"><Trophy className="h-3 w-3" />{s.xp} XP</span>
              <span className="inline-flex items-center gap-1"><Crown className="h-3 w-3" />Rang #{s.rank}</span>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default StudentBadge;
