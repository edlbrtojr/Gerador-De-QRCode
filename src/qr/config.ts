import type {
  CornerDotType,
  CornerSquareType,
  DotType,
  DrawType,
  ErrorCorrectionLevel,
  ShapeType,
} from "qr-code-styling";

export interface QrAppConfig {
  data: string;
  width: number;
  margin: number;
  errorCorrectionLevel: ErrorCorrectionLevel;
  drawType: DrawType;
  shape: ShapeType;
  dotType: DotType;
  dotsColor: string;
  backgroundColor: string;
  cornersSquareType: CornerSquareType;
  cornersSquareColor: string;
  cornersDotType: CornerDotType;
  cornersDotColor: string;
  imageDataUrl: string | null;
  imageSize: number;
  hideBackgroundDots: boolean;
  /** Raio dos cantos da imagem exportada / moldura (px), não dos módulos do QR. */
  frameBorderRadius: number;
}

export const defaultConfig: QrAppConfig = {
  data: "https://example.com",
  width: 320,
  margin: 8,
  errorCorrectionLevel: "Q",
  drawType: "canvas",
  shape: "square",
  dotType: "rounded",
  dotsColor: "#111827",
  backgroundColor: "#ffffff",
  cornersSquareType: "extra-rounded",
  cornersSquareColor: "#111827",
  cornersDotType: "dot",
  cornersDotColor: "#111827",
  imageDataUrl: null,
  imageSize: 0.35,
  hideBackgroundDots: true,
  frameBorderRadius: 0,
};

export function clampedQrSize(width: number): number {
  return Math.max(120, Math.min(800, Math.round(width)));
}

export const dotTypes: DotType[] = [
  "square",
  "dots",
  "rounded",
  "extra-rounded",
  "classy",
  "classy-rounded",
];

export const cornerSquareTypes: CornerSquareType[] = [
  "square",
  "dot",
  "extra-rounded",
  "rounded",
  "dots",
  "classy",
  "classy-rounded",
];

export const cornerDotTypes: CornerDotType[] = [
  "square",
  "dot",
  "rounded",
  "dots",
  "classy",
  "classy-rounded",
  "extra-rounded",
];
