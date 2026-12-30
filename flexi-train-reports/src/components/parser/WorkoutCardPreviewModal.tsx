import { Copy, Instagram, Palette, Send, Zap } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import type { ParsedWorkout } from "@/lib/workoutParserModel";
import {
  MAX_BRAND_HANDLE_LENGTH,
  MAX_MOTIVATIONAL_QUOTE_LENGTH,
  WORKOUT_CARD_THEME_LIST,
  type WorkoutCardPreferences,
} from "@/lib/workoutCardTheme";
import { cn } from "@/lib/utils";
import WorkoutCardPreview from "./WorkoutCardPreview";

interface WorkoutCardPreviewModalProps {
  open: boolean;
  onClose: () => void;
  parsedWorkout: ParsedWorkout | null;
  studentName: string;
  dateFormatted: string;
  workoutType?: string;
  preferences: WorkoutCardPreferences;
  trainerSignatureLine?: string;
  onUpdatePreferences: (patch: Partial<WorkoutCardPreferences>) => void;
  canSendWhatsapp: boolean;
  showWhatsappApiButton?: boolean;
  isExporting: boolean;
  isSendingWhatsapp: boolean;
  onDownloadStory: () => void;
  onCopyText: () => void;
  onRequestSendWhatsapp: () => void;
}

const PREVIEW_SCALE = 0.42;
const CARD_BASE_WIDTH = 720;

const WorkoutCardPreviewModal = ({
  open,
  onClose,
  parsedWorkout,
  studentName,
  dateFormatted,
  workoutType,
  preferences,
  trainerSignatureLine,
  onUpdatePreferences,
  canSendWhatsapp,
  showWhatsappApiButton = true,
  isExporting,
  isSendingWhatsapp,
  onDownloadStory,
  onCopyText,
  onRequestSendWhatsapp,
}: WorkoutCardPreviewModalProps) => {
  if (!parsedWorkout) return null;

  const estimatedHeight = Math.max(1280, 760 + parsedWorkout.exercises.length * (preferences.displayMode === "detailed" ? 96 : 64));

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            Pré-visualizar &amp; Personalizar Cartão
          </DialogTitle>
          <DialogDescription>
            Escolha a paleta de cores, o modo de exibição e sua assinatura antes de baixar ou
            compartilhar.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)] gap-6 items-start pt-2">
          {/* Preview escalado fiel ao PNG exportado */}
          <div className="flex justify-center">
            <div
              className="rounded-xl border border-border/70 bg-muted/30 p-2 overflow-y-auto overflow-x-hidden max-h-[620px]"
              style={{
                width: `${Math.round(CARD_BASE_WIDTH * PREVIEW_SCALE) + 18}px`,
              }}
            >
              <div
                style={{
                  width: `${Math.round(CARD_BASE_WIDTH * PREVIEW_SCALE)}px`,
                  height: `${Math.round(estimatedHeight * PREVIEW_SCALE)}px`,
                  position: "relative",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    transform: `scale(${PREVIEW_SCALE})`,
                    transformOrigin: "top left",
                    width: `${CARD_BASE_WIDTH}px`,
                  }}
                >
                  <WorkoutCardPreview
                    id="inline-workout-card-preview"
                    parsedWorkout={parsedWorkout}
                    studentName={studentName}
                    date={dateFormatted}
                    workoutType={workoutType}
                    preferences={preferences}
                    trainerSignatureLine={trainerSignatureLine}
                    previewMode="inline"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Controles de personalização e ações */}
          <div className="space-y-5 min-w-0">
            {/* Temas */}
            <div className="space-y-2.5">
              <Label className="text-sm font-semibold">Paleta de Cores</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WORKOUT_CARD_THEME_LIST.map((theme) => {
                  const isActive = preferences.themeId === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => onUpdatePreferences({ themeId: theme.id })}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border p-3 text-left transition-all",
                        isActive
                          ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                          : "border-border bg-card hover:bg-muted/50",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="h-9 w-9 shrink-0 rounded-lg border border-white/15 shadow-sm flex items-center justify-center"
                        style={{ background: theme.backgroundGradient }}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: theme.accent }}
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-foreground truncate">
                          {theme.label}
                        </span>
                        <span className="block text-[11px] text-muted-foreground leading-tight">
                          {theme.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Modo Compacto vs Detalhado */}
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Nível de Detalhe</Label>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={preferences.displayMode === "compact" ? "default" : "outline"}
                  size="sm"
                  onClick={() => onUpdatePreferences({ displayMode: "compact" })}
                >
                  Compacto (Totais)
                </Button>
                <Button
                  type="button"
                  variant={preferences.displayMode === "detailed" ? "default" : "outline"}
                  size="sm"
                  onClick={() => onUpdatePreferences({ displayMode: "detailed" })}
                >
                  Detalhado (Séries/Cargas)
                </Button>
              </div>
            </div>

            {/* Marca pessoal */}
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="card-brand-handle">Assinatura / Instagram (opcional)</Label>
                  <Badge variant="outline" className="text-[10px] font-normal">
                    Salvo na sua conta
                  </Badge>
                </div>
                <Input
                  id="card-brand-handle"
                  value={preferences.brandHandle}
                  maxLength={MAX_BRAND_HANDLE_LENGTH}
                  onChange={(e) => onUpdatePreferences({ brandHandle: e.target.value })}
                  placeholder="Ex.: @seuinstagram (deixe vazio para ocultar)"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="card-motivational-quote">Frase do rodapé (opcional)</Label>
                <Input
                  id="card-motivational-quote"
                  value={preferences.motivationalQuote}
                  maxLength={MAX_MOTIVATIONAL_QUOTE_LENGTH}
                  onChange={(e) => onUpdatePreferences({ motivationalQuote: e.target.value })}
                  placeholder="Ex.: Foco, consistência e evolução."
                />
              </div>
            </div>

            {/* Ações */}
            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-border">
              <Button
                type="button"
                onClick={onDownloadStory}
                disabled={isExporting}
                className="btn-fitness flex-1 min-w-[140px]"
              >
                {isExporting ? (
                  <Zap className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Instagram className="h-4 w-4 mr-2" />
                )}
                {isExporting ? "Gerando..." : "Baixar Story"}
              </Button>

              <Button type="button" variant="outline" onClick={onCopyText}>
                <Copy className="h-4 w-4 mr-2" />
                Copiar Texto
              </Button>

              {showWhatsappApiButton && (
                <Button
                  type="button"
                  onClick={onRequestSendWhatsapp}
                  disabled={!canSendWhatsapp || isSendingWhatsapp}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  {isSendingWhatsapp ? (
                    <Zap className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Enviar WhatsApp
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default WorkoutCardPreviewModal;
