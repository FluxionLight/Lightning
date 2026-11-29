const EDITABLE = "input,textarea,select,[contenteditable=true]";
const editable = (target: EventTarget | null) => target instanceof Element && !!target.closest(EDITABLE);
const element = (node: Node | EventTarget | null) => node instanceof Element ? node : node instanceof Node ? node.parentElement : null;
const textLayer = (node: Node | EventTarget | null) => element(node)?.closest<HTMLElement>(".pdf-text-layer") ?? null;

/** Keep browser text/image selection out of the desk, while preserving actual editors. */
export function initDesktopInteraction(): void {
  const clear = () => { const selection = getSelection(); if (selection && !selection.isCollapsed) selection.removeAllRanges(); };
  document.addEventListener("selectstart", event => { if (!editable(event.target) && !textLayer(event.target)) event.preventDefault(); });
  document.addEventListener("dragstart", event => { if ((event.target as Element).closest("#reading-workspace,.tab-document-flight")) event.preventDefault(); });
  document.addEventListener("pointerdown", event => { if (!editable(event.target) && !textLayer(event.target)) clear(); }, true);
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !editable(event.target)) clear();
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "a" && !editable(event.target)) {
      event.preventDefault();
      const layer = textLayer(getSelection()?.anchorNode ?? null) ?? document.querySelector(".document-active .pdf-text-layer");
      clear();
      if (layer) {
        const range = document.createRange();
        range.selectNodeContents(layer);
        getSelection()?.addRange(range);
      }
    }
  }, true);
  document.addEventListener("selectionchange", () => {
    const selection = getSelection(); if (!selection || selection.isCollapsed) return;
    if (editable(element(selection.anchorNode)) && editable(element(selection.focusNode))) return;
    const layer = textLayer(selection.anchorNode);
    if (layer && layer === textLayer(selection.focusNode)) return;
    const workspace = document.getElementById("reading-workspace");
    if (workspace && Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i)).some(range => range.intersectsNode(workspace))) clear();
  });
  document.addEventListener("copy", event => {
    const selection = getSelection();
    if (!selection || selection.isCollapsed || !selection.rangeCount) return;
    const layer = textLayer(selection.anchorNode);
    if (!layer || layer !== textLayer(selection.focusNode)) return;
    // Absolute-positioned glyphs must not insert a browser-generated newline per character.
    const text = selection.getRangeAt(0).cloneContents().textContent ?? "";
    event.clipboardData?.setData("text/plain", text);
    event.preventDefault();
  });
}
