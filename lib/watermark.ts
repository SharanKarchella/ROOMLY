import sharp from 'sharp';

const WATERMARK_TEXT = 'Roomly.ai';
const FREE_MAX_WIDTH = 1024;

function buildWatermarkSvg(width: number, height: number): Buffer {
  const fontSize = Math.round(Math.max(16, width * 0.025));
  const padding = 20;

  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <style>
      text { font-family: Arial, sans-serif; font-size: ${fontSize}px; font-weight: bold; }
    </style>
    <!-- bottom-right watermark -->
    <text
      x="${width - padding}"
      y="${height - padding}"
      text-anchor="end"
      fill="white"
      opacity="0.85"
      stroke="black"
      stroke-width="0.5"
      stroke-opacity="0.4"
    >${WATERMARK_TEXT}</text>
    <!-- subtle diagonal tiled watermark -->
    <text
      x="${Math.round(width * 0.5)}"
      y="${Math.round(height * 0.5)}"
      text-anchor="middle"
      dominant-baseline="middle"
      fill="white"
      opacity="0.12"
      transform="rotate(-30 ${Math.round(width * 0.5)} ${Math.round(height * 0.5)})"
      font-size="${fontSize * 2.5}"
    >${WATERMARK_TEXT}</text>
  </svg>`;

  return Buffer.from(svg);
}

export async function applyWatermark(inputBuffer: Buffer): Promise<Buffer> {
  const meta = await sharp(inputBuffer).metadata();
  const width = Math.min(meta.width ?? FREE_MAX_WIDTH, FREE_MAX_WIDTH);

  // Process to buffer first so we get accurate final dimensions
  const resizedBuffer = await sharp(inputBuffer)
    .resize(width, undefined, { withoutEnlargement: true })
    .toBuffer();

  const { width: w, height: h } = await sharp(resizedBuffer).metadata();
  const watermarkSvg = buildWatermarkSvg(w!, h!);

  return sharp(resizedBuffer)
    .composite([{ input: watermarkSvg, blend: 'over' }])
    .jpeg({ quality: 80 })
    .toBuffer();
}

export async function processHd(inputBuffer: Buffer): Promise<Buffer> {
  return sharp(inputBuffer)
    .resize(2048, undefined, { withoutEnlargement: true })
    .jpeg({ quality: 92 })
    .toBuffer();
}
