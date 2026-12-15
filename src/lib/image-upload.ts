const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export interface ImageOptimizeOptions {
  maxDimension?: number;
  quality?: number;
  preserveTransparency?: boolean;
}

function loadHtmlImage(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function compressImageForUpload(
  file: File,
  options: ImageOptimizeOptions = {}
): Promise<File> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Formato no permitido. Usa una fotografía JPG, PNG o WebP.');
  }

  const maxDimension = options.maxDimension ?? 1600;
  const quality = options.quality ?? 0.84;
  const preserveTransparency = options.preserveTransparency ?? false;

  const loaded = await loadHtmlImage(file);
  try {
    const srcW = loaded.width || maxDimension;
    const srcH = loaded.height || maxDimension;
    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      if (file.size <= MAX_UPLOAD_BYTES) return file;
      throw new Error('La imagen excede el límite permitido de 5 MB.');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    loaded.draw(ctx, targetW, targetH);

    const targetMime =
      preserveTransparency && file.type === 'image/png' ? 'image/webp' : 'image/webp';

    let blob = await canvasToBlob(canvas, targetMime, quality);
    if (!blob || (blob.type !== 'image/webp' && blob.type !== 'image/png')) {
      blob = await canvasToBlob(canvas, 'image/jpeg', 0.86);
    }

    if (!blob) {
      if (file.size <= MAX_UPLOAD_BYTES) return file;
      throw new Error('No se pudo optimizar la imagen.');
    }

    if (blob.size > file.size && file.size <= 1.2 * 1024 * 1024 && scale === 1) {
      return file;
    }

    if (blob.size > MAX_UPLOAD_BYTES) {
      blob = await canvasToBlob(canvas, 'image/jpeg', 0.72);
    }

    if (!blob || blob.size > MAX_UPLOAD_BYTES) {
      throw new Error('La imagen supera los 5 MB incluso tras optimizarla. Elige otra fotografía.');
    }

    const ext =
      blob.type === 'image/png' ? 'png' : blob.type === 'image/jpeg' ? 'jpg' : 'webp';
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'imagen';
    return new File([blob], `${baseName}.${ext}`, { type: blob.type });
  } finally {
    loaded.cleanup();
  }
}

export async function uploadAdminImage(
  adminFetch: (input: string, init?: RequestInit) => Promise<Response>,
  file: File,
  folder: 'products' | 'categories' | 'promotions' | 'brand',
  options?: ImageOptimizeOptions
): Promise<string> {
  const optimized = await compressImageForUpload(file, options);
  const fd = new FormData();
  fd.append('file', optimized);
  fd.append('folder', folder);

  const res = await adminFetch('/api/admin/upload', {
    method: 'POST',
    body: fd,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'No se pudo subir la imagen al servidor.');
  }
  if (!data.url) {
    throw new Error('El servidor no devolvió la URL de la fotografía.');
  }
  return String(data.url);
}
