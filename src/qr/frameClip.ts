/**
 * Cantos arredondados na imagem final (não nos módulos do QR).
 */

export async function roundedPngBlob(source: Blob, radiusPx: number): Promise<Blob> {
  const bmp = await createImageBitmap(source);
  const w = bmp.width;
  const h = bmp.height;
  const r = Math.min(Math.max(0, radiusPx), w / 2, h / 2);

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(0, 0, w, h, r);
  } else {
    legacyRoundRect(ctx, 0, 0, w, h, r);
  }
  ctx.clip();
  ctx.drawImage(bmp, 0, 0);
  ctx.restore();
  bmp.close();

  const out = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png"),
  );
  if (!out) throw new Error("Falha ao gerar PNG");
  return out;
}

function legacyRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function readSvgPixelSize(svg: Element, fallbackW: number, fallbackH: number): { w: number; h: number } {
  const wAttr = svg.getAttribute("width");
  const hAttr = svg.getAttribute("height");
  if (wAttr && hAttr && !wAttr.includes("%") && !hAttr.includes("%")) {
    const w = Number.parseFloat(wAttr);
    const h = Number.parseFloat(hAttr);
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) return { w, h };
  }
  const vb = svg.getAttribute("viewBox");
  if (vb) {
    const parts = vb.trim().split(/[\s,]+/).filter(Boolean);
    if (parts.length === 4) {
      const w = Number.parseFloat(parts[2]!);
      const h = Number.parseFloat(parts[3]!);
      if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) return { w, h };
    }
  }
  return { w: fallbackW, h: fallbackH };
}

export function injectSvgOuterRoundClip(
  svgMarkup: string,
  radiusPx: number,
  fallbackWidth: number,
  fallbackHeight: number,
): string {
  if (radiusPx <= 0) return svgMarkup;

  const parser = new DOMParser();
  const doc = parser.parseFromString(svgMarkup, "image/svg+xml");
  const svg = doc.documentElement;
  if (!svg || svg.tagName.toLowerCase() !== "svg") return svgMarkup;

  const parseErr = doc.querySelector("parsererror");
  if (parseErr) return svgMarkup;

  const { w: widthPx, h: heightPx } = readSvgPixelSize(svg, fallbackWidth, fallbackHeight);

  const ns = "http://www.w3.org/2000/svg";
  const clipId = "qrOuterFrameClip";
  const r = Math.min(radiusPx, widthPx / 2, heightPx / 2);

  let defs = svg.querySelector(":scope > defs");
  if (!defs) {
    defs = doc.createElementNS(ns, "defs");
    svg.insertBefore(defs, svg.firstChild);
  }

  defs.querySelector(`#${clipId}`)?.remove();

  const clipPath = doc.createElementNS(ns, "clipPath");
  clipPath.setAttribute("id", clipId);
  const rect = doc.createElementNS(ns, "rect");
  rect.setAttribute("x", "0");
  rect.setAttribute("y", "0");
  rect.setAttribute("width", String(widthPx));
  rect.setAttribute("height", String(heightPx));
  rect.setAttribute("rx", String(r));
  rect.setAttribute("ry", String(r));
  clipPath.appendChild(rect);
  defs.appendChild(clipPath);

  const group = doc.createElementNS(ns, "g");
  group.setAttribute("clip-path", `url(#${clipId})`);

  const children = [...svg.children];
  for (const child of children) {
    if (child === defs) continue;
    group.appendChild(child);
  }
  svg.appendChild(group);

  return new XMLSerializer().serializeToString(doc);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}
