import { BrowserMultiFormatReader, BarcodeFormat } from '@zxing/library';
import { createCanvas, loadImage } from 'canvas';
import fs from 'fs';

async function main() {
  const codeReader = new BrowserMultiFormatReader();
  
  // Find latest media file
  const dir = '/Users/amanvijay/.gemini/antigravity/brain/6834310f-aa65-4a74-babf-907061155b33/';
  const files = fs.readdirSync(dir).filter(f => f.startsWith('media__') && f.endsWith('.png'));
  files.sort();
  const latest = dir + files[files.length - 1];
  console.log("Reading file:", latest);
  
  const img = await loadImage(latest);
  const canvas = createCanvas(img.width, img.height);
  const ctx = canvas.getContext('2d');
  
  // Optional: add white padding if the image is tightly cropped
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, img.width, img.height);
  ctx.drawImage(img, 0, 0);
  
  try {
    // Decode directly from canvas
    // Note: zxing requires HTMLCanvasElement in browser, but works with node-canvas if polyfilled.
    // simpler:
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const result = codeReader.decodeBitmap({
        width: imageData.width,
        height: imageData.height,
        data: new Uint8ClampedArray(imageData.data)
    } as any);
  } catch(e) {}
}
main();
