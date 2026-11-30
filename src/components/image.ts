const MAX_DIMENSION = 1400;
export const MAX_DOC_BYTES = 2 * 1024 * 1024;
const MAX_MB = MAX_DOC_BYTES / 1024 / 1024;

/** Approximate decoded size of a base64 data URL. */
export const dataUrlBytes = (dataUrl: string) => Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);

export function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/** Downscales and re-encodes images as JPEG so storage stays small. */
export async function compressImage(source: Blob | string, maxDim = MAX_DIMENSION): Promise<string> {
  const url = typeof source === 'string' ? source : await readAsDataUrl(source);
  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not read image'));
    img.src = url;
  });
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.85);
}

/** Compresses an image so the stored copy is at most 2 MB; throws if that is not possible. */
export async function compressToLimit(source: Blob | string, maxDim = MAX_DIMENSION): Promise<string> {
  for (const dim of [maxDim, 1000, 700]) {
    const dataUrl = await compressImage(source, dim);
    if (dataUrlBytes(dataUrl) <= MAX_DOC_BYTES) return dataUrl;
  }
  throw new Error(`Image is larger than ${MAX_MB} MB even after compression. Please use a smaller image.`);
}

export async function fileToStoredDataUrl(file: File): Promise<{ dataUrl: string; type: string }> {
  if (file.type.startsWith('image/')) return { dataUrl: await compressToLimit(file), type: 'image/jpeg' };
  if (file.type === 'application/pdf') {
    if (file.size > MAX_DOC_BYTES) throw new Error(`PDF is larger than ${MAX_MB} MB (${(file.size / 1024 / 1024).toFixed(1)} MB). Please upload a smaller file or a photo.`);
    return { dataUrl: await readAsDataUrl(file), type: file.type };
  }
  throw new Error('Only images or PDF files are allowed.');
}
