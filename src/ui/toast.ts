let hideTimer: number | undefined;

/** Aviso curto no rodapé da tela; o elemento tem aria-live, então leitores de tela anunciam. */
export function showToast(message: string): void {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("is-visible");
  window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => el.classList.remove("is-visible"), 2400);
}
