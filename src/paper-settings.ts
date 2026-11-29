import type { PdfViewer } from "./pdf-viewer";
import { normalizePaperAppearance } from "./paper-appearance";

export function openPaperSettings(viewer: PdfViewer): void {
  const tab = viewer.activeTab;
  if (!tab || document.querySelector("dialog[open]")) return;
  const dialog = document.createElement("dialog");
  dialog.className = "reader-settings paper-settings";
  dialog.innerHTML = `<div class="paper-settings-heading"><h2>纸张</h2><button class="btn icon paper-settings-close" aria-label="关闭纸张设置">×</button></div>
    <p class="paper-settings-file muted"></p>
    <div class="paper-tone-options" role="group" aria-label="纸张效果">
      <button class="paper-tone" data-tone="normal"><span class="paper-tone-sample normal">Aa</span>普通</button>
      <button class="paper-tone" data-tone="green"><span class="paper-tone-sample green">Aa</span>淡绿</button>
      <button class="paper-tone" data-tone="yellow"><span class="paper-tone-sample yellow">Aa</span>淡黄</button>
      <button class="paper-tone" data-tone="dark"><span class="paper-tone-sample dark">Aa</span>深色模式</button>
    </div>
    <label class="paper-check"><input type="checkbox" name="invertImages"><span>当使用夜间模式时反转PDF内图片的颜色</span></label>
    <label class="paper-check"><input type="checkbox" name="deepen"><span>加深颜色</span></label>
    <p class="settings-error" role="alert"></p>
    <div class="settings-actions"><span class="muted">自动记忆此文件的设置</span><button class="btn primary paper-settings-done">完成</button></div>`;
  dialog.querySelector(".paper-settings-file")!.textContent = tab.title;
  const invert = dialog.querySelector<HTMLInputElement>('[name="invertImages"]')!;
  const deepen = dialog.querySelector<HTMLInputElement>('[name="deepen"]')!;
  const error = dialog.querySelector<HTMLElement>(".settings-error")!;
  const sync = () => {
    const value = normalizePaperAppearance(tab.state.paperAppearance);
    dialog.querySelectorAll<HTMLButtonElement>(".paper-tone").forEach(button => {
      button.setAttribute("aria-pressed", String(button.dataset.tone === value.tone));
    });
    invert.checked = value.invertImages;
    invert.disabled = value.tone !== "dark";
    deepen.checked = value.deepen;
  };
  const apply = async (value: typeof tab.state.paperAppearance) => {
    error.textContent = "";
    try { await viewer.setPaperAppearance(tab.id, value); }
    catch (failure) { error.textContent = String(failure); }
    if (dialog.isConnected) sync();
  };
  dialog.querySelectorAll<HTMLButtonElement>(".paper-tone").forEach(button => {
    button.onclick = () => {
      void apply({ ...tab.state.paperAppearance, tone: button.dataset.tone as typeof tab.state.paperAppearance.tone });
      sync();
    };
  });
  invert.onchange = () => { void apply({ ...tab.state.paperAppearance, invertImages: invert.checked }); };
  deepen.onchange = () => { void apply({ ...tab.state.paperAppearance, deepen: deepen.checked }); };
  dialog.querySelectorAll<HTMLButtonElement>(".paper-settings-close,.paper-settings-done").forEach(button => { button.onclick = () => dialog.close(); });
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  sync();
  dialog.showModal();
}
