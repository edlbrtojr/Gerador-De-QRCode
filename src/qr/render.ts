import QRCodeStyling, { type Options } from "qr-code-styling";
import { clampedQrSize, type QrAppConfig } from "./config";
import {
  injectSvgOuterRoundClip,
  roundedPngBlob,
  triggerBlobDownload,
} from "./frameClip";

let qr: QRCodeStyling | null = null;
let hadImage = false;

function toOptions(cfg: QrAppConfig): Options {
  const size = clampedQrSize(cfg.width);
  const base: Options = {
    width: size,
    height: size,
    type: cfg.drawType,
    shape: cfg.shape,
    data: cfg.data.trim() || " ",
    margin: Math.max(0, Math.min(48, Math.round(cfg.margin))),
    qrOptions: {
      errorCorrectionLevel: cfg.errorCorrectionLevel,
    },
    dotsOptions: {
      type: cfg.dotType,
      color: cfg.dotsColor,
    },
    backgroundOptions: {
      color: cfg.backgroundColor,
    },
    cornersSquareOptions: {
      type: cfg.cornersSquareType,
      color: cfg.cornersSquareColor,
    },
    cornersDotOptions: {
      type: cfg.cornersDotType,
      color: cfg.cornersDotColor,
    },
  };

  if (cfg.imageDataUrl) {
    base.image = cfg.imageDataUrl;
    base.imageOptions = {
      hideBackgroundDots: cfg.hideBackgroundDots,
      imageSize: Math.min(0.5, Math.max(0.15, cfg.imageSize)),
      margin: 4,
      saveAsBlob: true,
    };
  }

  return base;
}

/**
 * Recria o QR no contêiner quando é preciso limpar estado interno
 * (ex.: remover imagem após ter estado definida).
 */
function recreate(container: HTMLElement, cfg: QrAppConfig): void {
  container.replaceChildren();
  qr = new QRCodeStyling(toOptions(cfg));
  qr.append(container);
  hadImage = Boolean(cfg.imageDataUrl);
}

export function syncQr(container: HTMLElement, cfg: QrAppConfig): void {
  const hasImage = Boolean(cfg.imageDataUrl);
  if (qr && hadImage && !hasImage) {
    recreate(container, cfg);
    return;
  }

  if (!qr) {
    qr = new QRCodeStyling(toOptions(cfg));
    qr.append(container);
    hadImage = hasImage;
    return;
  }

  qr.update(toOptions(cfg));
  hadImage = hasImage;
}

/** PNG do QR atual, já com os cantos arredondados quando pedido. Requer a prévia em canvas. */
export async function getPngBlob(frameBorderRadius = 0): Promise<Blob | null> {
  if (!qr) return null;
  const raw = await qr.getRawData("png");
  if (!raw || !(raw instanceof Blob)) return null;
  return frameBorderRadius > 0 ? roundedPngBlob(raw, frameBorderRadius) : raw;
}

export async function downloadPng(
  name = "qr-code",
  frameBorderRadius = 0,
): Promise<boolean> {
  const blob = await getPngBlob(frameBorderRadius);
  if (!blob) return false;
  triggerBlobDownload(blob, `${name}.png`);
  return true;
}

export async function downloadSvg(
  name = "qr-code",
  frameBorderRadius = 0,
  pixelSize?: number,
): Promise<boolean> {
  if (!qr) return false;
  if (frameBorderRadius <= 0) {
    await qr.download({ name, extension: "svg" });
    return true;
  }
  const raw = await qr.getRawData("svg");
  if (!raw) return false;
  const text = raw instanceof Blob ? await raw.text() : "";
  if (!text) return false;
  const size = pixelSize ?? 300;
  const processed = injectSvgOuterRoundClip(text, frameBorderRadius, size, size);
  const blob = new Blob([processed], { type: "image/svg+xml;charset=utf-8" });
  triggerBlobDownload(blob, `${name}.svg`);
  return true;
}
