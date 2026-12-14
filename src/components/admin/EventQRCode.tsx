"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Copy } from "lucide-react";
import { BASE_PATH, withBasePath } from "@/lib/basePath";
import { DEFAULT_EVENT_SLUG } from "@/lib/eventInfo";

// GF(256) tables
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
let gfInit = false;

function initGF() {
  if (gfInit) return;
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_EXP[i + 255] = x;
    GF_LOG[x] = i;
    x = (x << 1) ^ (x >= 128 ? 0x11d : 0);
  }
  gfInit = true;
}

function gfMul(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsEncode(data: Uint8Array, numEc: number): Uint8Array {
  initGF();
  let poly = [1];
  for (let i = 0; i < numEc; i++) {
    const next = new Array(poly.length + 1).fill(0);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= gfMul(poly[j], GF_EXP[i]);
      next[j + 1] ^= poly[j];
    }
    poly = next;
  }

  const rem = new Uint8Array(numEc);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    for (let j = 0; j < numEc - 1; j++) {
      rem[j] = rem[j + 1] ^ gfMul(poly[j + 1], factor);
    }
    rem[numEc - 1] = gfMul(poly[numEc], factor);
  }
  return rem;
}

interface QRSpec {
  v: number;
  size: number;
  dataBytes: number;
  ecBytes: number;
  blocks: number;
  align: number[];
}

const QR_SPECS: Record<number, QRSpec> = {
  1: { v: 1, size: 21, dataBytes: 16, ecBytes: 10, blocks: 1, align: [] },
  2: { v: 2, size: 25, dataBytes: 28, ecBytes: 16, blocks: 1, align: [6, 18] },
  3: { v: 3, size: 29, dataBytes: 44, ecBytes: 26, blocks: 1, align: [6, 22] },
  4: { v: 4, size: 33, dataBytes: 64, ecBytes: 18, blocks: 2, align: [6, 26] },
  5: { v: 5, size: 37, dataBytes: 86, ecBytes: 24, blocks: 2, align: [6, 30] },
  6: { v: 6, size: 41, dataBytes: 108, ecBytes: 16, blocks: 4, align: [6, 34] },
};

function generateQRMatrix(text: string): boolean[][] {
  initGF();
  const rawBytes = new TextEncoder().encode(text);
  const needed = rawBytes.length + 3;
  let spec: QRSpec | null = null;
  for (let v = 1; v <= 6; v++) {
    if (QR_SPECS[v].dataBytes >= needed) {
      spec = QR_SPECS[v];
      break;
    }
  }
  if (!spec) spec = QR_SPECS[6];

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(rawBytes.length, 8);
  for (const b of rawBytes) pushBits(b, 8);

  const termLen = Math.min(4, spec.dataBytes * 8 - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const pad = [0xec, 0x11];
  let pIdx = 0;
  while (bits.length < spec.dataBytes * 8) {
    pushBits(pad[pIdx % 2], 8);
    pIdx++;
  }

  const fullData = new Uint8Array(spec.dataBytes);
  for (let i = 0; i < spec.dataBytes; i++) {
    let byteVal = 0;
    for (let b = 0; b < 8; b++) byteVal = (byteVal << 1) | bits[i * 8 + b];
    fullData[i] = byteVal;
  }

  const blocks = spec.blocks;
  const bytesPerBlock = Math.floor(spec.dataBytes / blocks);
  const ecPerBlock = spec.ecBytes;
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];

  for (let i = 0; i < blocks; i++) {
    const dBlock = fullData.slice(i * bytesPerBlock, (i + 1) * bytesPerBlock);
    dataBlocks.push(dBlock);
    ecBlocks.push(rsEncode(dBlock, ecPerBlock));
  }

  const finalCodewords: number[] = [];
  for (let i = 0; i < bytesPerBlock; i++) {
    for (let b = 0; b < blocks; b++) finalCodewords.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (let b = 0; b < blocks; b++) finalCodewords.push(ecBlocks[b][i]);
  }

  const size = spec.size;
  const matrix: number[][] = Array.from({ length: size }, () => new Array(size).fill(-1));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const nr = r0 + r;
        const nc = c0 + c;
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        if (r === -1 || r === 7 || c === -1 || c === 7) matrix[nr][nc] = 0;
        else if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) matrix[nr][nc] = 1;
        else matrix[nr][nc] = 0;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    matrix[6][i] = i % 2 === 0 ? 1 : 0;
    matrix[i][6] = i % 2 === 0 ? 1 : 0;
  }

  if (spec.align.length > 0) {
    for (const r of spec.align) {
      for (const c of spec.align) {
        if (matrix[r][c] !== -1) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            matrix[r + dr][c + dc] = Math.abs(dr) === 2 || Math.abs(dc) === 2 || (dr === 0 && dc === 0) ? 1 : 0;
          }
        }
      }
    }
  }

  matrix[size - 8][8] = 1;

  const formatBits = 0x5412; // Level M, Mask 0
  for (let i = 0; i < 15; i++) {
    const bit = (formatBits >> i) & 1;
    if (i < 6) matrix[8][i] = bit;
    else if (i === 6) matrix[8][7] = bit;
    else if (i === 7) matrix[8][8] = bit;
    else if (i === 8) matrix[7][8] = bit;
    else matrix[14 - i][8] = bit;

    if (i < 8) matrix[size - 1 - i][8] = bit;
    else matrix[8][size - 15 + i] = bit;
  }

  const codewordBits: number[] = [];
  for (const cw of finalCodewords) {
    for (let b = 7; b >= 0; b--) codewordBits.push((cw >> b) & 1);
  }

  let bitIdx = 0;
  let upwards = true;
  for (let col = size - 1; col > 0; col -= 2) {
    if (col === 6) col--;
    for (let rowStep = 0; rowStep < size; rowStep++) {
      const row = upwards ? size - 1 - rowStep : rowStep;
      for (let c = 0; c < 2; c++) {
        const curCol = col - c;
        if (matrix[row][curCol] === -1) {
          const rawBit = bitIdx < codewordBits.length ? codewordBits[bitIdx++] : 0;
          const mask = (row + curCol) % 2 === 0 ? 1 : 0;
          matrix[row][curCol] = rawBit ^ mask;
        }
      }
    }
    upwards = !upwards;
  }

  return matrix.map((row) => row.map((val) => val === 1));
}

export function EventQRCode({ slug }: { slug: string; title: string }) {
  const [url, setUrl] = useState("");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const matrixRef = useRef<boolean[][] | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      // Acara utama trial dibuka di /photobooth; acara lain di /photobooth/<slug>.
      const fullUrl = `${window.location.origin}${slug === DEFAULT_EVENT_SLUG ? BASE_PATH : withBasePath(`/${slug}`)}`;
      setUrl(fullUrl);
      const matrix = generateQRMatrix(fullUrl);
      matrixRef.current = matrix;

      const canvas = canvasRef.current;
      if (canvas) {
        const quiet = 4;
        const totalModules = matrix.length + quiet * 2;
        const scale = 8;
        canvas.width = totalModules * scale;
        canvas.height = totalModules * scale;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = "#000000";
          for (let r = 0; r < matrix.length; r++) {
            for (let c = 0; c < matrix[r].length; c++) {
              if (matrix[r][c]) {
                ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
              }
            }
          }
        }
      }
    }
  }, [slug]);

  const downloadPNG = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement("a");
    link.href = canvas.toDataURL("image/png");
    link.download = `qrcode-${slug}.png`;
    link.click();
  };

  const downloadSVG = () => {
    const matrix = matrixRef.current;
    if (!matrix) return;
    const quiet = 4;
    const size = matrix.length + quiet * 2;
    let rects = "";
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (matrix[r][c]) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#000000"/>`;
        }
      }
    }
    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="1024" height="1024"><rect width="${size}" height="${size}" fill="#ffffff"/>${rects}</svg>`;
    const blob = new Blob([svgStr], { type: "image/svg+xml" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `qrcode-${slug}.svg`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const copyLink = () => {
    if (url) {
      navigator.clipboard.writeText(url);
      alert("Link disalin!");
    }
  };

  if (!url) return null;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 p-4">
      <canvas ref={canvasRef} className="w-48 h-48 rounded-xl shadow-sm border bg-white" />
      <div className="flex flex-col items-center sm:items-start gap-3">
        <h3 className="font-bold text-lg hidden sm:block">Akses Tamu</h3>
        <p className="text-sm text-wedding-brown/90 hidden sm:block mb-1">Tamu bisa memindai QR ini atau membuka link:</p>
        <a href={url} target="_blank" rel="noreferrer" className="text-wedding-olive font-medium hover:text-wedding-olive-hover hover:underline text-center sm:text-left text-sm mb-1 break-all">
          {url}
        </a>
        <div className="flex flex-wrap justify-center sm:justify-start gap-2">
          <button
            onClick={downloadPNG}
            className="inline-flex items-center min-h-[44px] px-3.5 py-2 text-xs font-semibold bg-wedding-olive text-wedding-on-dark rounded-lg hover:bg-wedding-olive-hover transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-eucalyptus"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            Unduh PNG
          </button>
          <button
            onClick={downloadSVG}
            className="inline-flex items-center min-h-[44px] px-3.5 py-2 text-xs font-semibold bg-wedding-olive text-wedding-on-dark rounded-lg hover:bg-wedding-olive-hover transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-eucalyptus"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            Unduh SVG
          </button>
          <button
            onClick={copyLink}
            className="inline-flex items-center min-h-[44px] px-3.5 py-2 text-xs font-semibold bg-wedding-beige text-wedding-brown border border-wedding-eucalyptus rounded-lg hover:bg-wedding-taupe/50 transition active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wedding-eucalyptus"
          >
            <Copy className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} aria-hidden="true" />
            Salin Link
          </button>
        </div>
      </div>
    </div>
  );
}
