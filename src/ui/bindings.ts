import {
  clampedQrSize,
  cornerDotTypes,
  cornerSquareTypes,
  defaultConfig,
  dotTypes,
  type QrAppConfig,
} from "../qr/config";
import { downloadPng, downloadSvg, getPngBlob, syncQr } from "../qr/render";
import { buildPixPayload } from "../qr/pix";
import { buildWifiPayload, type WifiPayloadInput } from "../qr/wifi";
import { showToast } from "./toast";
import type { CornerDotType, CornerSquareType, DotType, DrawType, ErrorCorrectionLevel, ShapeType } from "qr-code-styling";

let storedLogo: string | null = null;
let autoLogoActive = false;

/* Helpers DOM */

function $<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemento não encontrado: #${id}`);
  return el as T;
}

const input = (id: string) => $<HTMLInputElement>(id);
const select = (id: string) => $<HTMLSelectElement>(id);

function readConfig(): QrAppConfig {
  return {
    ...defaultConfig,
    data: $<HTMLTextAreaElement>("data").value,
    width: Number(input("width").value),
    margin: Number(input("margin").value),
    errorCorrectionLevel: select("ecc").value as ErrorCorrectionLevel,
    drawType: select("drawType").value as DrawType,
    shape: select("shape").value as ShapeType,
    dotType: select("dotType").value as DotType,
    dotsColor: input("dotsColor").value,
    backgroundColor: input("bgColor").value,
    cornersSquareType: select("cornersSquareType").value as CornerSquareType,
    cornersSquareColor: input("cornersSquareColor").value,
    cornersDotType: select("cornersDotType").value as CornerDotType,
    cornersDotColor: input("cornersDotColor").value,
    hideBackgroundDots: input("hideBgDots").checked,
    imageSize: Number(input("imageSize").value),
    frameBorderRadius: Number(input("frameBorderRadius").value),
    imageDataUrl: storedLogo,
  };
}

/** Nomes em pt-BR para os tipos da qr-code-styling; um tipo novo da lib sem entrada aqui aparece com o nome original. */
const STYLE_LABELS: Record<string, string> = {
  square: "Quadrado",
  dots: "Pontos",
  dot: "Círculo",
  rounded: "Arredondado",
  "extra-rounded": "Bem arredondado",
  classy: "Elegante",
  "classy-rounded": "Elegante arredondado",
};

function fillSelect(id: string, values: readonly string[]): void {
  const sel = select(id);
  sel.replaceChildren(
    ...values.map((v) => {
      const opt = document.createElement("option");
      opt.value = v;
      opt.textContent = STYLE_LABELS[v] ?? v;
      return opt;
    }),
  );
}

function applyConfigToForm(cfg: QrAppConfig): void {
  $<HTMLTextAreaElement>("data").value = cfg.data;
  input("width").value = String(cfg.width);
  input("margin").value = String(cfg.margin);
  select("ecc").value = cfg.errorCorrectionLevel;
  select("drawType").value = cfg.drawType;
  select("shape").value = cfg.shape;
  select("dotType").value = cfg.dotType;
  input("dotsColor").value = cfg.dotsColor;
  input("bgColor").value = cfg.backgroundColor;
  select("cornersSquareType").value = cfg.cornersSquareType;
  input("cornersSquareColor").value = cfg.cornersSquareColor;
  select("cornersDotType").value = cfg.cornersDotType;
  input("cornersDotColor").value = cfg.cornersDotColor;
  input("hideBgDots").checked = cfg.hideBackgroundDots;
  input("imageSize").value = String(cfg.imageSize);
  input("frameBorderRadius").value = String(cfg.frameBorderRadius);
  storedLogo = cfg.imageDataUrl;
  input("logo").value = "";
}

/* Rótulos, sliders e paletas refletem o estado atual */

function updateLabels(cfg: QrAppConfig): void {
  $("widthLabel").textContent = `${cfg.width} px`;
  $("marginLabel").textContent = `${cfg.margin} px`;
  $("imageSizeLabel").textContent = `${Math.round(cfg.imageSize * 100)}%`;
  $("frameRadiusLabel").textContent = `${cfg.frameBorderRadius} px`;
  $("dotsColorHex").textContent = cfg.dotsColor;
  $("bgColorHex").textContent = cfg.backgroundColor;
  $("cornersSquareColorHex").textContent = cfg.cornersSquareColor;
  $("cornersDotColorHex").textContent = cfg.cornersDotColor;

  for (const range of document.querySelectorAll<HTMLInputElement>('input[type="range"]')) {
    const min = Number(range.min);
    const max = Number(range.max);
    const pct = ((Number(range.value) - min) / (max - min)) * 100;
    range.style.setProperty("--fill", `${pct}%`);
  }

  for (const preset of document.querySelectorAll<HTMLButtonElement>(".preset")) {
    const { fg, corner, bg } = preset.dataset;
    const match =
      fg === cfg.dotsColor &&
      fg === cfg.cornersDotColor &&
      corner === cfg.cornersSquareColor &&
      bg === cfg.backgroundColor;
    preset.setAttribute("aria-pressed", String(match));
  }
}

function applyPreviewFrame(container: HTMLElement, radiusPx: number): void {
  const target = container.firstElementChild as HTMLElement | null;
  if (!target) return;
  target.style.borderRadius = radiusPx > 0 ? `${radiusPx}px` : "";
}

let debounceTimer: number | undefined;

function render(container: HTMLElement): void {
  const cfg = readConfig();
  updateLabels(cfg);
  syncQr(container, cfg);
  applyPreviewFrame(container, cfg.frameBorderRadius);
}

function scheduleSync(container: HTMLElement): void {
  window.clearTimeout(debounceTimer);
  // 60 ms: arrastar um slider dispara dezenas de eventos; redesenhar todos trava a prévia em celulares fracos.
  debounceTimer = window.setTimeout(() => render(container), 60);
}

function syncNow(container: HTMLElement): void {
  window.clearTimeout(debounceTimer);
  render(container);
}

function setEmpty(empty: boolean): void {
  $("stage").classList.toggle("is-empty", empty);
  for (const id of ["downloadPng", "downloadSvg", "copyPng"]) {
    $<HTMLButtonElement>(id).disabled = empty;
  }
}

/* Geradores rápidos */

// BASE_URL mantém os caminhos certos quando o app é servido num subdiretório (GitHub Pages).
const logo = (file: string) => `${import.meta.env.BASE_URL}logos/${file}`;

interface QuickGenerator {
  logo: string;
  statusEmpty: string;
  statusReady: string;
  build(): string | null;
}

function readVal(id: string): string {
  return (document.getElementById(id) as HTMLInputElement | null)?.value ?? "";
}

const GENERATORS: Record<string, QuickGenerator> = {
  instagram: {
    logo: logo("instagram.svg"),
    statusEmpty: "Digite o usuário do Instagram.",
    statusReady: "Link do perfil pronto.",
    build() {
      const user = readVal("instagramUser").trim().replace(/^@+/, "").replace(/\s+/g, "");
      return user ? `https://instagram.com/${user}` : null;
    },
  },

  whatsapp: {
    logo: logo("whatsapp.svg"),
    statusEmpty: "Digite o telefone com DDI e DDD, por exemplo 55 11 99999-9999.",
    statusReady: "Link do WhatsApp pronto.",
    build() {
      const phone = readVal("whatsappPhone").replace(/\D/g, "");
      if (!phone) return null;
      const message = readVal("whatsappMessage").trim();
      return `https://wa.me/${phone}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
    },
  },

  "google-places": {
    logo: logo("google-maps.svg"),
    statusEmpty: "Cole o link do local no Google Maps.",
    statusReady: "Link do Google Maps pronto.",
    build() {
      return readVal("googlePlacesUrl").trim() || null;
    },
  },

  pix: {
    logo: logo("pix-svgrepo-com.svg"),
    statusEmpty: "Preencha chave, nome do recebedor e cidade.",
    statusReady: "Pix Copia e Cola pronto para qualquer app de banco.",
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
    logo: logo("wifi.svg"),
    statusEmpty: "Digite o nome da rede.",
    statusReady: "Aponte a câmera para entrar na rede sem digitar a senha.",
    build() {
      return buildWifiPayload({
        ssid: readVal("wifiSsid"),
        password: readVal("wifiPassword"),
        security: (readVal("wifiSecurity") as WifiPayloadInput["security"]) || "WPA",
        hidden: input("wifiHidden").checked,
      });
    },
  },
};

function currentType(): string {
  return document.querySelector<HTMLInputElement>('input[name="quickType"]:checked')?.value ?? "";
}

// O textarea guarda o payload dos atalhos; isto preserva o que o usuário digitou no modo manual.
let manualText = "";
let lastType = "";

function applyQuickType(container: HTMLElement): void {
  const type = currentType();
  const status = $("quickStatus");
  const data = $<HTMLTextAreaElement>("data");

  if (type !== lastType) {
    if (!lastType) manualText = data.value;
    if (!type) data.value = manualText;
    lastType = type;
  }

  for (const el of document.querySelectorAll<HTMLElement>("[data-quick-type]")) {
    el.hidden = el.dataset.quickType !== type;
  }

  if (!type) {
    if (autoLogoActive) {
      storedLogo = null;
      autoLogoActive = false;
    }
    status.textContent = "";
    delete status.dataset.state;
    setEmpty(!$<HTMLTextAreaElement>("data").value.trim());
    syncNow(container);
    return;
  }

  const gen = GENERATORS[type];
  if (!gen) return;

  // O logo do serviço só entra se o usuário não tiver enviado um logo próprio.
  if (!storedLogo || autoLogoActive) {
    storedLogo = gen.logo;
    autoLogoActive = true;
  }

  if (type === "wifi") {
    $("wifiPasswordWrap").hidden = readVal("wifiSecurity") === "nopass";
  }

  const payload = gen.build();
  status.textContent = payload ? gen.statusReady : gen.statusEmpty;
  status.dataset.state = payload ? "ok" : "pending";
  setEmpty(!payload);
  if (!payload) {
    syncNow(container);
    return;
  }

  $<HTMLTextAreaElement>("data").value = payload;
  syncNow(container);
}

/* Logo */

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function useLogoFile(container: HTMLElement, file: File | undefined): Promise<void> {
  if (!file) return;
  if (!file.type.startsWith("image/")) {
    showToast("Escolha um arquivo de imagem.");
    return;
  }
  storedLogo = await readFileAsDataUrl(file);
  autoLogoActive = false;
  $("logoName").textContent = file.name;
  syncNow(container);
  showToast("Logo aplicado");
}

function initDropzone(container: HTMLElement): void {
  const zone = $("dropzone");
  const fileInput = input("logo");

  fileInput.addEventListener("change", () => void useLogoFile(container, fileInput.files?.[0]));

  zone.addEventListener("dragover", (ev) => {
    ev.preventDefault();
    zone.classList.add("is-dragover");
  });
  zone.addEventListener("dragleave", () => zone.classList.remove("is-dragover"));
  zone.addEventListener("drop", (ev) => {
    ev.preventDefault();
    zone.classList.remove("is-dragover");
    void useLogoFile(container, ev.dataTransfer?.files[0]);
  });

  $("clearLogo").addEventListener("click", () => {
    storedLogo = null;
    autoLogoActive = false;
    fileInput.value = "";
    $("logoName").textContent = "Arraste uma imagem ou clique para escolher";
    syncNow(container);
    showToast("Logo removido");
  });
}

/* Exportação */

/** Exportar exige o tipo de desenho certo; troca a prévia temporariamente e restaura depois. */
async function withDrawType<T>(container: HTMLElement, type: DrawType, fn: () => Promise<T>): Promise<T> {
  const drawSel = select("drawType");
  const previous = drawSel.value;
  if (previous !== type) {
    drawSel.value = type;
    syncNow(container);
  }
  try {
    return await fn();
  } finally {
    if (previous !== type) {
      drawSel.value = previous;
      syncNow(container);
    }
  }
}

function fileName(): string {
  return `qr-${currentType() || "code"}`;
}

function initExport(container: HTMLElement): void {
  $("downloadPng").addEventListener("click", async () => {
    const cfg = readConfig();
    const ok = await withDrawType(container, "canvas", () => downloadPng(fileName(), cfg.frameBorderRadius));
    if (ok) showToast("PNG baixado");
  });

  $("downloadSvg").addEventListener("click", async () => {
    const cfg = readConfig();
    const ok = await withDrawType(container, "svg", () =>
      downloadSvg(fileName(), cfg.frameBorderRadius, clampedQrSize(cfg.width)),
    );
    if (ok) showToast("SVG baixado");
  });

  $("copyPng").addEventListener("click", async () => {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
      showToast("Seu navegador não permite copiar imagens. Use Baixar PNG.");
      return;
    }
    const cfg = readConfig();
    try {
      // O Safari exige que o ClipboardItem seja criado dentro do clique, por isso a Promise vai direto nele.
      const blob = withDrawType(container, "canvas", () => getPngBlob(cfg.frameBorderRadius)).then((b) => {
        if (!b) throw new Error("PNG indisponível");
        return b;
      });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      showToast("Imagem copiada");
    } catch {
      showToast("Não foi possível copiar. Use Baixar PNG.");
    }
  });
}

/* Init */

export function initBindings(): void {
  const container = $("qrContainer");
  fillSelect("dotType", dotTypes);
  fillSelect("cornersSquareType", cornerSquareTypes);
  fillSelect("cornersDotType", cornerDotTypes);

  applyConfigToForm(defaultConfig);
  // Começa vazio no modo manual: o usuário vê o estado "preencha" em vez de um QR de example.com.
  $<HTMLTextAreaElement>("data").value = "";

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
    $(id).addEventListener("input", onChange);
    $(id).addEventListener("change", onChange);
  }

  $("data").addEventListener("input", () => {
    setEmpty(!$<HTMLTextAreaElement>("data").value.trim());
    onChange();
  });

  for (const radio of document.querySelectorAll<HTMLInputElement>('input[name="quickType"]')) {
    radio.addEventListener("change", () => applyQuickType(container));
  }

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
    $(id).addEventListener("input", () => applyQuickType(container));
  }
  $("wifiSecurity").addEventListener("change", () => applyQuickType(container));
  $("wifiHidden").addEventListener("change", () => applyQuickType(container));

  for (const preset of document.querySelectorAll<HTMLButtonElement>(".preset")) {
    preset.addEventListener("click", () => {
      const { fg = "#111827", corner = fg, bg = "#ffffff" } = preset.dataset;
      input("dotsColor").value = fg;
      input("cornersDotColor").value = fg;
      input("cornersSquareColor").value = corner;
      input("bgColor").value = bg;
      syncNow(container);
    });
  }

  initDropzone(container);
  initExport(container);
  applyQuickType(container);
}
