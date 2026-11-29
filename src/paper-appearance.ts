import type { PaperAppearance } from "./types";

export function normalizePaperAppearance(value?: Partial<PaperAppearance> | null): PaperAppearance {
  return {
    tone: value?.tone === "green" || value?.tone === "yellow" || value?.tone === "dark" ? value.tone : "normal",
    invertImages: value?.invertImages === true,
    deepen: value?.deepen === true,
  };
}

export function paperAppearanceKey(value?: Partial<PaperAppearance>): string {
  const appearance = normalizePaperAppearance(value);
  return `${appearance.tone}:${appearance.invertImages}:${appearance.deepen}`;
}
