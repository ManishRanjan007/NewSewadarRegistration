const MAX_DIMENSION = 1400;
const MAX_PDF_BYTES = 4 * 1024 * 1024;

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

export async function fileToStoredDataUrl(file: File): Promise<{ dataUrl: string; type: string }> {
  if (file.type.startsWith('image/')) return { dataUrl: await compressImage(file), type: 'image/jpeg' };
  if (file.type === 'application/pdf') {
    if (file.size > MAX_PDF_BYTES) throw new Error('PDF is larger than 4 MB. Please upload a smaller file or a photo.');
    return { dataUrl: await readAsDataUrl(file), type: file.type };
  }
  throw new Error('Only images or PDF files are allowed.');
}
