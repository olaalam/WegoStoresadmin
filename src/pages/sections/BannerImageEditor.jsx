import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/i18n/I18nProvider";

const MAX_SIDE = 4000;
const clampSide = (value) =>
  Math.min(MAX_SIDE, Math.max(1, Math.round(Number(value) || 1)));

function draw(canvas, image, settings) {
  const { zoom, x, y } = settings;
  const width = clampSide(settings.width);
  const height = clampSide(settings.height);
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  // Zoom 100% shows the whole picture inside the chosen size.
  const scale =
    Math.min(width / image.naturalWidth, height / image.naturalHeight) *
    (zoom / 100);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  // x / y: 0 = left or top edge, 50 = centre, 100 = right or bottom edge.
  context.drawImage(image, ((width - w) * x) / 100, ((height - h) * y) / 100, w, h);
}

// The picture is uploaded as it is. These settings are sent with it
// (`image_settings`) and describe how to show it.
export default function BannerImageEditor({ file, url, title, value, onChange }) {
  const { t } = useI18n();
  const canvasRef = useRef(null);
  const [image, setImage] = useState(null);
  const settings = value?.width !== undefined ? value : null;

  const defaults = (picture) => ({
    width: picture.naturalWidth,
    height: picture.naturalHeight,
    zoom: 100,
    x: 50,
    y: 50,
  });

  useEffect(() => {
    setImage(null);
    const isFile = file instanceof File;
    const src = isFile ? URL.createObjectURL(file) : url?.trim();
    if (!src) return;
    const next = new Image();
    let cancelled = false;
    next.onload = () => {
      if (cancelled) return;
      setImage(next);
      if (!settings) onChange(defaults(next));
    };
    next.src = src;
    return () => {
      cancelled = true;
      if (isFile) URL.revokeObjectURL(src);
    };
    // Reload only when the picture changes, not on every setting change.
  }, [file, url]);

  useEffect(() => {
    if (image && settings) draw(canvasRef.current, image, settings);
  }, [image, settings]);

  const update = (patch) => onChange({ ...settings, ...patch });
  const commitSides = () =>
    update({ width: clampSide(settings.width), height: clampSide(settings.height) });

  if (!image || !settings) return null;

  const sliders = [
    ["zoom", "Zoom", 10, 400],
    ["x", "Move left / right", 0, 100],
    ["y", "Move up / down", 0, 100],
  ];

  return (
    <div className="space-y-3">
      <div className="flex justify-center rounded-xl border border-border/70 bg-muted/40 p-2">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={title || t("Preview")}
          className="h-auto max-h-96 w-auto max-w-full bg-background shadow-sm"
        />
      </div>

      <div className="flex flex-wrap items-end gap-3">
        {[["width", "Width (px)"], ["height", "Height (px)"]].map(([key, label]) => (
          <div key={key} className="w-32 space-y-1">
            <Label className="text-xs">{t(label)}</Label>
            <Input
              type="number"
              min={1}
              max={MAX_SIDE}
              value={settings[key]}
              onChange={(e) => update({ [key]: e.target.value === "" ? "" : Math.min(MAX_SIDE, Number(e.target.value)) })}
              onBlur={commitSides}
              // Enter must not submit the whole section.
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                commitSides();
              }}
              className="h-10 bg-background"
            />
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange(defaults(image))}
        >
          {t("Reset")}
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {sliders.map(([key, label, min, max]) => (
          <label key={key} className="space-y-1 text-xs font-medium">
            <span className="flex justify-between">
              {t(label)}
              <span className="text-muted-foreground">{settings[key]}%</span>
            </span>
            <input
              type="range"
              min={min}
              max={max}
              value={settings[key]}
              onChange={(e) => update({ [key]: Number(e.target.value) })}
              className="w-full accent-zinc-900 dark:accent-zinc-100"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
