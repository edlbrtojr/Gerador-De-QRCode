import {
  clampedQrSize,
  cornerDotTypes,
  cornerSquareTypes,
  defaultConfig,
  dotTypes,
  type QrAppConfig,
} from "../qr/config";
import { downloadPng, downloadSvg, syncQr } from "../qr/render";
import { buildPixPayload } from "../qr/pix";
import { buildWifiPayload, type WifiPayloadInput } from "../qr/wifi";
import type { CornerDotType, CornerSquareType, DotType, DrawType, ErrorCorrectionLevel, ShapeType } from "qr-code-styling";

let storedLogo: string | null = null;
let autoLogoActive = false;

/* ── Helpers DOM ── */

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemento em falta: #${id}`);
  return el;
}

function readConfig(): QrAppConfig {
  const data = (document.getElementById("data") as HTMLTextAreaElement).value;
  const width = Number((document.getElementById("width") as HTMLInputElement).value);
  const margin = Number((document.getElementById("margin") as HTMLInputElement).value);
  const ecc = (document.getElementById("ecc") as HTMLSelectElement).value as ErrorCorrectionLevel;
  const drawType = (document.getElementById("drawType") as HTMLSelectElement).value as DrawType;
  const shape = (document.getElementById("shape") as HTMLSelectElement).value as ShapeType;
  const dotType = (document.getElementById("dotType") as HTMLSelectElement).value as DotType;
  const dotsColor = (document.getElementById("dotsColor") as HTMLInputElement).value;
  const backgroundColor = (document.getElementById("bgColor") as HTMLInputElement).value;
  const cornersSquareType = (document.getElementById("cornersSquareType") as HTMLSelectElement)
    .value as CornerSquareType;
  const cornersSquareColor = (document.getElementById("cornersSquareColor") as HTMLInputElement).value;
  const cornersDotType = (document.getElementById("cornersDotType") as HTMLSelectElement).value as CornerDotType;
  const cornersDotColor = (document.getElementById("cornersDotColor") as HTMLInputElement).value;
  const hideBackgroundDots = (document.getElementById("hideBgDots") as HTMLInputElement).checked;
  const imageSize = Number((document.getElementById("imageSize") as HTMLInputElement).value);
  const frameBorderRadius = Number((document.getElementById("frameBorderRadius") as HTMLInputElement).value);

  return {
    ...defaultConfig,
    data,
    width,
    margin,
    errorCorrectionLevel: ecc,
    drawType,
    shape,
    dotType,
    dotsColor,
    backgroundColor,
    cornersSquareType,
    cornersSquareColor,
    cornersDotType,
    cornersDotColor,
    hideBackgroundDots,
    imageSize,
    frameBorderRadius,
    imageDataUrl: storedLogo,
  };
}

function fillSelect(id: string, values: readonly string[]): void {
  const sel = document.getElementById(id) as HTMLSelectElement;
  sel.replaceChildren();
  for (const v of values) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    sel.appendChild(opt);
  }
}

function applyConfigToForm(cfg: QrAppConfig): void {
  (document.getElementById("data") as HTMLTextAreaElement).value = cfg.data;
  (document.getElementById("width") as HTMLInputElement).value = String(cfg.width);
  (document.getElementById("margin") as HTMLInputElement).value = String(cfg.margin);
  (document.getElementById("ecc") as HTMLSelectElement).value = cfg.errorCorrectionLevel;
  (document.getElementById("drawType") as HTMLSelectElement).value = cfg.drawType;
  (document.getElementById("shape") as HTMLSelectElement).value = cfg.shape;
  (document.getElementById("dotType") as HTMLSelectElement).value = cfg.dotType;
  (document.getElementById("dotsColor") as HTMLInputElement).value = cfg.dotsColor;
  (document.getElementById("bgColor") as HTMLInputElement).value = cfg.backgroundColor;
  (document.getElementById("cornersSquareType") as HTMLSelectElement).value = cfg.cornersSquareType;
  (document.getElementById("cornersSquareColor") as HTMLInputElement).value = cfg.cornersSquareColor;
  (document.getElementById("cornersDotType") as HTMLSelectElement).value = cfg.cornersDotType;
  (document.getElementById("cornersDotColor") as HTMLInputElement).value = cfg.cornersDotColor;
  (document.getElementById("hideBgDots") as HTMLInputElement).checked = cfg.hideBackgroundDots;
  (document.getElementById("imageSize") as HTMLInputElement).value = String(cfg.imageSize);
  (document.getElementById("frameBorderRadius") as HTMLInputElement).value = String(cfg.frameBorderRadius);
  storedLogo = cfg.imageDataUrl;
  (document.getElementById("logo") as HTMLInputElement).value = "";
}

function updateLabels(cfg: QrAppConfig): void {
  const w = document.getElementById("widthLabel");
  const m = document.getElementById("marginLabel");
  const i = document.getElementById("imageSizeLabel");
  const f = document.getElementById("frameRadiusLabel");
  if (w) w.textContent = String(cfg.width);
  if (m) m.textContent = String(cfg.margin);
  if (i) i.textContent = cfg.imageSize.toFixed(2);
  if (f) f.textContent = String(cfg.frameBorderRadius);
}

function applyPreviewFrame(container: HTMLElement, radiusPx: number): void {
  if (radiusPx <= 0) {
    container.style.borderRadius = "";
    container.style.overflow = "";
    return;
  }
  container.style.borderRadius = `${radiusPx}px`;
  container.style.overflow = "hidden";
}

let debounceTimer: number | undefined;

function scheduleSync(container: HTMLElement): void {
  window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    const cfg = readConfig();
    updateLabels(cfg);
    syncQr(container, cfg);
    applyPreviewFrame(container, cfg.frameBorderRadius);
  }, 60);
}

function syncNow(container: HTMLElement): void {
  window.clearTimeout(debounceTimer);
  const cfg = readConfig();
  updateLabels(cfg);
  syncQr(container, cfg);
  applyPreviewFrame(container, cfg.frameBorderRadius);
}

/* ── Quick generators ── */

const QUICK_LOGOS: Record<string, string> = {
  instagram: "/logos/instagram.svg",
  whatsapp: "/logos/whatsapp.svg",
  "google-places": "/logos/google-maps.svg",
  pix: "/logos/pix-svgrepo-com.svg",
  wifi: "/logos/wifi.svg",
};

interface QuickGenerator {
  logo: string;
  statusEmpty: string;
  statusReady: string;
  build(): string | null;
}

function normalizeInstagramUser(value: string): string {
  return value.trim().replace(/^@+/, "").replace(/\s+/g, "");
}

function readVal(id: string): string {
  const el = document.getElementById(id) as HTMLInputElement | null;
  return el?.value ?? "";
}

function readChecked(id: string): boolean {
  const el = document.getElementById(id) as HTMLInputElement | null;
  return el?.checked ?? false;
}

const GENERATORS: Record<string, QuickGenerator> = {
  instagram: {
    logo: QUICK_LOGOS.instagram,
    statusEmpty: "Preenche o utilizador do Instagram para gerar o link.",
    statusReady: "Link do Instagram gerado e aplicado ao QR.",
    build() {
      const user = normalizeInstagramUser(readVal("instagramUser"));
      if (!user) return null;
      return `https://instagram.com/${user}`;
    },
  },

  whatsapp: {
    logo: QUICK_LOGOS.whatsapp,
    statusEmpty: "Preenche o telefone com DDI para gerar o link do WhatsApp.",
    statusReady: "Link do WhatsApp gerado e aplicado ao QR.",
    build() {
      const phone = readVal("whatsappPhone").replace(/\D/g, "");
      const message = readVal("whatsappMessage");
      if (!phone) return null;
      const msgPart = message.trim() ? `?text=${encodeURIComponent(message.trim())}` : "";
      return `https://wa.me/${phone}${msgPart}`;
    },
  },

  "google-places": {
    logo: QUICK_LOGOS["google-places"],
    statusEmpty: "Cola a URL do Google Maps/Places para gerar o QR.",
    statusReady: "Link do Google Places aplicado ao QR.",
    build() {
      const url = readVal("googlePlacesUrl").trim();
      if (!url) return null;
      return url;
    },
  },

  pix: {
    logo: QUICK_LOGOS.pix,
    statusEmpty: "Preenche chave, nome e cidade para gerar o Pix.",
    statusReady: "Payload Pix gerado e aplicado ao QR.",
    build() {
      return buildPixPayload({
        key: readVal("pixKey"),
        recipientName: readVal("pixName"),
        city: readVal("pixCity"),
        amount: readVal("pixAmount"),
        txid: readVal("pixTxid"),
        description: readVal("pixDescription"),
      });
    },
  },

  wifi: {
    logo: QUICK_LOGOS.wifi,
    statusEmpty: "Preenche o nome da rede (SSID) para gerar o QR WiFi.",
    statusReady: "QR WiFi gerado e aplicado.",
    build() {
      return buildWifiPayload({
        ssid: readVal("wifiSsid"),
        password: readVal("wifiPassword"),
        security: (readVal("wifiSecurity") as WifiPayloadInput["security"]) || "WPA",
        hidden: readChecked("wifiHidden"),
      });
    },
  },
};

function toggleWifiPasswordField(): void {
  const security = (document.getElementById("wifiSecurity") as HTMLSelectElement | null)?.value ?? "WPA";
  const wrap = document.getElementById("wifiPasswordWrap");
  if (wrap) wrap.hidden = security === "nopass";
}

function updateFieldsets(type: string): void {
  const manual = document.getElementById("fieldsetManual");
  if (manual) manual.hidden = Boolean(type);

  for (const el of document.querySelectorAll<HTMLElement>(".quick-fieldset")) {
    const match = el.id.replace("fieldset", "").toLowerCase();
    el.hidden = match !== type;
  }
}

function applyQuickType(container: HTMLElement): void {
  const type = (document.getElementById("quickType") as HTMLSelectElement).value;
  const status = document.getElementById("quickStatus");

  updateFieldsets(type);

  // modo manual
  if (!type) {
    if (autoLogoActive) {
      storedLogo = null;
      autoLogoActive = false;
    }
    if (status) status.textContent = "Modo manual ativo. Escreve URL ou texto no campo abaixo.";
    syncNow(container);
    return;
  }

  // aplica logo automático
  if (QUICK_LOGOS[type]) {
    storedLogo = QUICK_LOGOS[type];
    autoLogoActive = true;
  }

  // toggle campo senha wifi (se aplicável)
  if (type === "wifi") toggleWifiPasswordField();

  const gen = GENERATORS[type];
  if (!gen) return;

  const payload = gen.build();
  if (!payload) {
    if (status) status.textContent = gen.statusEmpty;
    return;
  }

  (document.getElementById("data") as HTMLTextAreaElement).value = payload;
  if (status) status.textContent = gen.statusReady;
  syncNow(container);
}

/* ── Init ── */

export function initBindings(): void {
  const container = $("qrContainer") as HTMLElement;
  fillSelect("dotType", dotTypes);
  fillSelect("cornersSquareType", cornerSquareTypes);
  fillSelect("cornersDotType", cornerDotTypes);

  applyConfigToForm(defaultConfig);
  updateLabels(defaultConfig);
  syncQr(container, defaultConfig);
  applyPreviewFrame(container, defaultConfig.frameBorderRadius);

  const onChange = () => scheduleSync(container);

  const styleIds = [
    "width",
    "margin",
    "frameBorderRadius",
    "ecc",
    "drawType",
    "shape",
    "dotType",
    "dotsColor",
    "bgColor",
    "cornersSquareType",
    "cornersSquareColor",
    "cornersDotType",
    "cornersDotColor",
    "hideBgDots",
    "imageSize",
  ];

  for (const id of styleIds) {
    document.getElementById(id)?.addEventListener("input", onChange);
    document.getElementById(id)?.addEventListener("change", onChange);
  }

  // Conteúdo manual
  document.getElementById("data")?.addEventListener("input", onChange);

  // Tipo rápido — change dispara reestruturação completa
  document.getElementById("quickType")?.addEventListener("change", () => applyQuickType(container));

  // Campos de todos os geradores rápidos — input re-gera payload
  const quickInputIds = [
    "instagramUser",
    "whatsappPhone",
    "whatsappMessage",
    "googlePlacesUrl",
    "pixKey",
    "pixName",
    "pixCity",
    "pixAmount",
    "pixTxid",
    "pixDescription",
    "wifiSsid",
    "wifiPassword",
    "wifiSecurity",
    "wifiHidden",
  ];

  for (const id of quickInputIds) {
    document.getElementById(id)?.addEventListener("input", () => applyQuickType(container));
    document.getElementById(id)?.addEventListener("change", () => applyQuickType(container));
  }

  // Estado inicial
  applyQuickType(container);

  document.getElementById("logo")?.addEventListener("change", async (ev) => {
    const input = ev.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      storedLogo = null;
      autoLogoActive = false;
      syncNow(container);
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    storedLogo = dataUrl;
    autoLogoActive = false;
    syncNow(container);
  });

  document.getElementById("clearLogo")?.addEventListener("click", () => {
    storedLogo = null;
    autoLogoActive = false;
    (document.getElementById("logo") as HTMLInputElement).value = "";
    syncNow(container);
  });

  document.getElementById("downloadPng")?.addEventListener("click", async () => {
    const drawSel = document.getElementById("drawType") as HTMLSelectElement;
    const previous = drawSel.value;
    if (previous !== "canvas") {
      drawSel.value = "canvas";
      syncNow(container);
    }
    const cfg = readConfig();
    await downloadPng("qr-code", cfg.frameBorderRadius);
    if (previous !== "canvas") {
      drawSel.value = previous;
      syncNow(container);
    }
  });

  document.getElementById("downloadSvg")?.addEventListener("click", async () => {
    const drawSel = document.getElementById("drawType") as HTMLSelectElement;
    const previous = drawSel.value;
    if (previous !== "svg") {
      drawSel.value = "svg";
      syncNow(container);
    }
    const cfg = readConfig();
    await downloadSvg("qr-code", cfg.frameBorderRadius, clampedQrSize(cfg.width));
    if (previous !== "svg") {
      drawSel.value = previous;
      syncNow(container);
    }
  });
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
