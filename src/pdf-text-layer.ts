import { invoke } from "@tauri-apps/api/core";
import type { PdfTextCharacter } from "./types";

/** Transparent glyphs follow PDFium coordinates, never the page bitmap's bounds. */
export class PdfTextLayer {
  private image: HTMLImageElement | null = null;
  private layer: HTMLElement | null = null;
  private page = -1;
  private revision = 0;
  private cache = new Map<number, PdfTextCharacter[]>();
  private pending = new Map<number, Promise<PdfTextCharacter[]>>();
  private observer = new ResizeObserver(() => this.resize());

  constructor(private tabId: number, private report: (message: string) => void) {}

  attach(image: HTMLImageElement): void {
    const page = Number(image.dataset.page);
    if (image === this.image && page === this.page && this.layer?.isConnected) {
      this.resize();
      return;
    }
    this.observer.disconnect();
    this.layer?.remove();
    this.layer = null;
    this.image = image;
    this.page = page;
    const revision = ++this.revision;
    this.observer.observe(image);
    void this.load(page).then(characters => {
      if (revision !== this.revision || !image.isConnected || this.image !== image) return;
      if (!characters.some(character => character.width > 0 && character.height > 0 && character.text.trim())) return;
      const layer = document.createElement("div");
      layer.className = "pdf-text-layer";
      layer.dataset.tab = String(this.tabId);
      layer.setAttribute("aria-label", "PDF 可选文字");
      const measure = document.createElement("canvas").getContext("2d")!;
      measure.font = "100px sans-serif";
      for (const character of characters) {
        const span = document.createElement("span");
        span.className = "pdf-text-char";
        span.textContent = character.text;
        if (character.width > 0 && character.height > 0) {
          span.style.left = `${character.x * 100}%`;
          span.style.top = `${character.y * 100}%`;
          span.style.height = `${character.height * 100}%`;
          span.style.fontSize = `calc(var(--text-page-height) * ${character.height})`;
          const ratio = character.width * image.width / (character.height * image.height);
          const measured = measure.measureText(character.text).width / 100;
          span.style.transform = `scaleX(${measured > 0 ? ratio / measured : 1})`;
        } else span.classList.add("pdf-text-break");
        layer.append(span);
      }
      this.layer = layer;
      image.parentElement!.append(layer);
      this.resize();
    }).catch(error => {
      if (revision === this.revision && image.isConnected) this.report(`文字暂时无法选择：${error}`);
    });
  }

  private async load(page: number): Promise<PdfTextCharacter[]> {
    const cached = this.cache.get(page);
    if (cached) return cached;
    const pending = this.pending.get(page);
    if (pending) return pending;
    const request = invoke<PdfTextCharacter[]>("page_text_layout", { tabId: this.tabId, pageIndex: page });
    this.pending.set(page, request);
    try {
      const characters = await request;
      if (this.cache.size >= 4) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(page, characters);
      return characters;
    } finally { this.pending.delete(page); }
  }

  private resize(): void {
    if (this.layer && this.image) this.layer.style.setProperty("--text-page-height", `${this.image.offsetHeight}px`);
  }

  destroy(): void {
    ++this.revision;
    this.observer.disconnect();
    this.layer?.remove();
    this.layer = null;
    this.image = null;
    this.cache.clear();
  }
}
