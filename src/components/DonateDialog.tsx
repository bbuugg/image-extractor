import { X, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/i18n";

interface DonateDialogProps {
  open: boolean;
  onClose: () => void;
}

export function DonateDialog({ open, onClose }: DonateDialogProps) {
  const { t } = useTranslation();

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-[280px] max-w-[90%] bg-background border shadow-2xl rounded-lg p-5 flex flex-col items-center gap-4 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-2 right-2 w-7 h-7 inline-flex items-center justify-center rounded-md text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
          title={t("maybeLater")}
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-1.5 text-primary">
          <Heart className="w-4 h-4 fill-red-500 text-red-500" />
          <span className="text-sm font-semibold">{t("donateTitle")}</span>
        </div>

        <p className="text-xs text-muted-foreground leading-relaxed text-center px-2">
          {t("donateDesc")}
        </p>

        <div className="rounded-md border bg-muted/30 p-2">
          <img
            src="qrcode.jpg"
            alt="WeChat QR"
            className="h-54 object-contain rounded-sm select-none"
            draggable={false}
          />
        </div>

        <div className="flex w-full gap-2 pt-1">
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1 h-9 text-xs"
          >
            {t("maybeLater")}
          </Button>
          <Button
            onClick={onClose}
            className="flex-1 h-9 text-xs"
          >
            {t("alreadyDonated")}
          </Button>
        </div>
      </div>
    </div>
  );
}
