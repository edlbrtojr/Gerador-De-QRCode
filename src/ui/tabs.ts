/** Abas do editor no padrão WAI-ARIA: clique, setas, Home e End. */
export function initTabs(): void {
  const list = document.querySelector<HTMLElement>(".tabs");
  if (!list) return;
  const tabs = [...list.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

  function select(index: number, focus: boolean): void {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute("aria-controls") ?? "");
      if (panel) panel.hidden = !selected;
    });
    list!.style.setProperty("--tab-index", String(index));
    if (focus) tabs[index]?.focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i, false));
    tab.addEventListener("keydown", (ev) => {
      const last = tabs.length - 1;
      const target =
        ev.key === "ArrowRight" ? (i === last ? 0 : i + 1)
        : ev.key === "ArrowLeft" ? (i === 0 ? last : i - 1)
        : ev.key === "Home" ? 0
        : ev.key === "End" ? last
        : -1;
      if (target < 0) return;
      ev.preventDefault();
      select(target, true);
    });
  });
}
