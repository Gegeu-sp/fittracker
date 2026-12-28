import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import ConfirmDialog from "@/components/ConfirmDialog";
import { toast } from "@/hooks/use-toast";
import { useTrainerProfile } from "@/hooks/useTrainerProfile";
import { buildPortalShareUrl, formatPortalShareText } from "@/lib/studentPortal";
import { buildWhatsAppShareUrl } from "@/lib/whatsappShare";
import {
  getStudentShareLink,
  regenerateStudentShareLink,
  upsertStudentShareLink,
} from "@/services/apiPortal";
import type { Aluno } from "@/types/aluno";

interface StudentPortalCardProps {
  student: Aluno;
}

const StudentPortalCard = ({ student }: StudentPortalCardProps) => {
  const queryClient = useQueryClient();
  const { profile } = useTrainerProfile();
  const [isUpdating, setIsUpdating] = useState(false);
  const [regenConfirmOpen, setRegenConfirmOpen] = useState(false);

  const { data: link, isLoading } = useQuery({
    queryKey: ["student-share-link", student.id],
    queryFn: () => getStudentShareLink(student.id),
    enabled: Boolean(student.id),
  });

  const shareUrl = link?.token ? buildPortalShareUrl(link.token) : "";

  const handleToggle = async (next: { isActive: boolean; showAssessmentSummary: boolean }) => {
    setIsUpdating(true);
    try {
      await upsertStudentShareLink(student.id, next);
      await queryClient.invalidateQueries({ queryKey: ["student-share-link", student.id] });
      toast({
        title: next.isActive ? "Portal atualizado" : "Portal desativado",
        description: next.isActive
          ? "As configurações de compartilhamento foram salvas."
          : "O link público não exibirá mais os dados do aluno.",
      });
    } catch (error) {
      console.error("Erro ao atualizar portal:", error);
      toast({
        title: "Erro ao atualizar portal",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRegenerate = async () => {
    setIsUpdating(true);
    try {
      await regenerateStudentShareLink(student.id);
      await queryClient.invalidateQueries({ queryKey: ["student-share-link", student.id] });
      setRegenConfirmOpen(false);
      toast({
        title: "Novo link gerado!",
        description: "O link anterior foi revogado imediatamente.",
      });
    } catch (error) {
      console.error("Erro ao regenerar link:", error);
      toast({
        title: "Erro ao regenerar link",
        description: "Tente novamente em instantes.",
        variant: "destructive",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast({ title: "Link copiado!", description: "Pronto para enviar ao aluno." });
    } catch {
      toast({
        title: "Não foi possível copiar automaticamente",
        description: "Selecione o endereço manualmente.",
        variant: "destructive",
      });
    }
  };

  const handleWhatsApp = () => {
    if (!shareUrl) return;
    const signature = [profile.displayName, profile.cref].filter(Boolean).join(" • ");
    const msg = formatPortalShareText(student.nome, shareUrl, signature || undefined);
    const url = buildWhatsAppShareUrl(msg, student);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <Card className="card-fitness">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Link2 className="h-4 w-4 text-primary" />
              Portal Público do Aluno
            </CardTitle>
            <CardDescription>
              Link exclusivo somente-leitura para acompanhar ficha ativa e últimos treinos sem login.
            </CardDescription>
          </div>
          {link && (
            <Badge
              variant="outline"
              className={
                link.is_active
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-border bg-muted text-muted-foreground"
              }
            >
              {link.is_active ? "Ativo" : "Desativado"}
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {isLoading ? (
          <p className="text-xs text-muted-foreground">Carregando configuração do portal...</p>
        ) : !link ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-dashed border-border/80 bg-muted/20 p-3.5">
            <p className="text-xs text-muted-foreground">
              Nenhum link público gerado ainda para {student.nome}.
            </p>
            <Button
              size="sm"
              className="btn-fitness shrink-0"
              disabled={isUpdating}
              onClick={() => handleToggle({ isActive: true, showAssessmentSummary: false })}
            >
              {isUpdating && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
              Gerar Link do Portal
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input readOnly value={shareUrl} className="text-xs font-mono" />
              <div className="flex items-center gap-1.5 shrink-0">
                <Button variant="outline" size="sm" onClick={handleCopy} title="Copiar link">
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                  Copiar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-emerald-600 dark:text-emerald-400"
                  onClick={handleWhatsApp}
                  title="Enviar via WhatsApp"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(shareUrl, "_blank", "noopener,noreferrer")}
                  title="Abrir portal"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
                <Label htmlFor={`portal-active-${student.id}`} className="text-xs cursor-pointer">
                  Link ativo (acessível)
                </Label>
                <Switch
                  id={`portal-active-${student.id}`}
                  checked={link.is_active}
                  disabled={isUpdating}
                  onCheckedChange={(checked) =>
                    handleToggle({
                      isActive: checked,
                      showAssessmentSummary: link.show_assessment_summary,
                    })
                  }
                />
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/20 px-3 py-2">
                <Label htmlFor={`portal-ass-${student.id}`} className="text-xs cursor-pointer">
                  Exibir última avaliação (só números)
                </Label>
                <Switch
                  id={`portal-ass-${student.id}`}
                  checked={link.show_assessment_summary}
                  disabled={isUpdating}
                  onCheckedChange={(checked) =>
                    handleToggle({
                      isActive: link.is_active,
                      showAssessmentSummary: checked,
                    })
                  }
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                Financeiro, e-mail, telefone, WhatsApp e fotos nunca são exibidos no portal.
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                disabled={isUpdating}
                onClick={() => setRegenConfirmOpen(true)}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Regenerar Link
              </Button>
            </div>
          </>
        )}
      </CardContent>

      <ConfirmDialog
        open={regenConfirmOpen}
        onClose={() => setRegenConfirmOpen(false)}
        onConfirm={handleRegenerate}
        title="Regenerar link do portal?"
        description="O link atual deixará de funcionar imediatamente e será substituído por um novo endereço exclusivo."
        confirmText="Regenerar"
        isLoading={isUpdating}
      />
    </Card>
  );
};

export default StudentPortalCard;
