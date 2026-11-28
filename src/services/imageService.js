const MAX_RAW_BYTES = 15 * 1024 * 1024;
const MIN_QUALITY = 0.3;
const QUALITY_STEP = 0.08;

function imageError(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => blob ? resolve(blob) : reject(imageError('IMAGE_ENCODE_FAILED', 'The image could not be compressed.')),
      mimeType,
      quality,
    );
  });
}

function drawBitmap(bitmap, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw imageError('CANVAS_UNAVAILABLE', 'Image compression is unavailable in this browser.');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  return canvas;
}

async function chooseOutputType(canvas) {
  const webp = await canvasToBlob(canvas, 'image/webp', 0.86);
  return webp.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
}

async function encodeWithinLimit(bitmap, width, height, maxBytes) {
  let currentWidth = width;
  let currentHeight = height;
  let mimeType;

  while (currentWidth >= 1 && currentHeight >= 1) {
    const canvas = drawBitmap(bitmap, currentWidth, currentHeight);
    mimeType ??= await chooseOutputType(canvas);

    for (let quality = 0.86; quality >= MIN_QUALITY - 0.001; quality -= QUALITY_STEP) {
      const blob = await canvasToBlob(canvas, mimeType, Math.max(MIN_QUALITY, quality));
      if (blob.size <= maxBytes) {
        return { blob, mimeType: blob.type || mimeType, width: currentWidth, height: currentHeight };
      }
    }

    if (currentWidth === 1 && currentHeight === 1) break;
    currentWidth = Math.max(1, Math.floor(currentWidth * 0.85));
    currentHeight = Math.max(1, Math.floor(currentHeight * 0.85));
  }

  throw imageError('IMAGE_TARGET_SIZE_UNREACHABLE', `The image could not be compressed below ${maxBytes} bytes.`);
}

export async function compressBillImage(file, { maxWidth = 1400, maxBytes = 220 * 1024 } = {}) {
  if (!file || typeof file.type !== 'string' || !file.type.startsWith('image/')) {
    throw imageError('INVALID_IMAGE_TYPE', 'Please choose a valid image file.');
  }
  if (!Number.isFinite(file.size) || file.size <= 0 || file.size > MAX_RAW_BYTES) {
    throw imageError('IMAGE_TOO_LARGE', 'The original image must be 15 MB or smaller.');
  }
  if (!Number.isFinite(maxWidth) || maxWidth <= 0 || !Number.isFinite(maxBytes) || maxBytes <= 0) {
    throw imageError('INVALID_IMAGE_OPTIONS', 'Image size limits must be positive numbers.');
  }
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') {
    throw imageError('IMAGE_API_UNAVAILABLE', 'Image compression is unavailable in this browser.');
  }

  let bitmap;
  try {
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      bitmap = await createImageBitmap(file);
    }
    const scale = Math.min(1, maxWidth / bitmap.width);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const result = await encodeWithinLimit(bitmap, width, height, maxBytes);

    return {
      ...result,
      sizeBytes: result.blob.size,
      previewUrl: URL.createObjectURL(result.blob),
    };
  } catch (error) {
    if (error?.code) throw error;
    throw imageError('IMAGE_DECODE_FAILED', 'The selected image could not be read.');
  } finally {
    bitmap?.close?.();
  }
}

export { MAX_RAW_BYTES };
