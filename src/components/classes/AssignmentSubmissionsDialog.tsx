import { useEffect, useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Loader2, Award, CheckCircle2, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  useTeacherSubmissions, useGradeSubmission, type SubmissionRow,
} from "@/hooks/useClasses";

interface Props {
  assignmentId: string | null;
  assignmentTitle?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AssignmentSubmissionsDialog = ({ assignmentId, assignmentTitle, open, onOpenChange }: Props) => {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const tr = (fr: string, en: string) => (lang === "fr" ? fr : en);

  const { data, isLoading } = useTeacherSubmissions(open ? assignmentId ?? undefined : undefined);
  const gradeMut = useGradeSubmission();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) setDrafts({});
  }, [open]);

  const handleGrade = async (s: SubmissionRow) => {
    if (!s.submission_id || !assignmentId) return;
    const raw = drafts[s.submission_id] ?? String(s.score ?? "");
    const score = Number(raw);
    if (!Number.isFinite(score) || score < 0 || score > 100) {
      toast({ variant: "destructive", title: tr("Note invalide (0-100)", "Invalid score (0-100)") });
      return;
    }
    try {
      await gradeMut.mutateAsync({
        submissionId: s.submission_id,
        score: Math.round(score),
        assignmentId,
      });
      toast({ title: tr("Note enregistrée", "Score saved") });
    } catch (e: any) {
      toast({ variant: "destructive", title: e.message ?? "Error" });
    }
  };

  const badgeFor = (st: SubmissionRow["status"]) => {
    if (st === "graded") return <Badge className="text-xs flex items-center gap-1"><Award className="h-3 w-3" />{tr("Noté", "Graded")}</Badge>;
    if (st === "submitted") return <Badge variant="secondary" className="text-xs flex items-center gap-1"><CheckCircle2 className="h-3 w-3" />{tr("Rendu", "Submitted")}</Badge>;
    return <Badge variant="destructive" className="text-xs flex items-center gap-1"><Clock className="h-3 w-3" />{tr("À rendre", "Pending")}</Badge>;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {tr("Soumissions", "Submissions")}
            {assignmentTitle ? ` — ${assignmentTitle}` : ""}
          </DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="py-6 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto" /></div>
        ) : (data ?? []).length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            {tr("Aucun élève dans cette classe.", "No students in this class.")}
          </p>
        ) : (
          <div className="space-y-2 max-h-[60vh] overflow-y-auto">
            {data!.map((s) => {
              const key = s.submission_id ?? s.student_id;
              const draftVal = drafts[s.submission_id ?? ""] ?? (s.score !== null ? String(s.score) : "");
              return (
                <div key={key} className="p-3 rounded-md border flex items-center justify-between gap-3 flex-wrap">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{s.display_name}</p>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {badgeFor(s.status)}
                      {s.submitted_at && (
                        <span className="text-xs text-muted-foreground">
                          {new Date(s.submitted_at).toLocaleString(lang === "fr" ? "fr-FR" : "en-US")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={draftVal}
                      onChange={(e) =>
                        setDrafts((d) => ({ ...d, [s.submission_id ?? ""]: e.target.value }))
                      }
                      placeholder="0-100"
                      disabled={!s.submission_id}
                      className="w-20 h-9"
                    />
                    <Button
                      size="sm"
                      onClick={() => handleGrade(s)}
                      disabled={!s.submission_id || gradeMut.isPending}
                    >
                      {gradeMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : tr("Noter", "Grade")}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AssignmentSubmissionsDialog;
