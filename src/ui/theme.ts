/**
 * Alternância claro/escuro. Sem escolha salva, segue o sistema (prefers-color-scheme);
 * o script inline no <head> aplica a escolha salva antes do primeiro paint.
 */

const STORAGE_KEY = "tema";

function isDark(): boolean {
  const forced = document.documentElement.dataset.theme;
  if (forced) return forced === "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function syncButton(button: HTMLElement): void {
  button.setAttribute("aria-label", isDark() ? "Usar tema claro" : "Usar tema escuro");
}

export function initTheme(): void {
  const button = document.getElementById("themeToggle");
  if (!button) return;
  syncButton(button);

  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next === "dark" ? "escuro" : "claro");
    } catch {
      // Navegação privada ou storage bloqueado: o tema vale só para esta visita.
    }
    syncButton(button);
  });

  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => syncButton(button));
}
