const DB_NAME = 'fb_media_db_v1';
const STORE_NAME = 'media_blobs';
const VIDEO_PREFIX = 'idb://';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

export function isIndexedDbMediaUrl(url: string): boolean {
  return Boolean(url && url.startsWith(VIDEO_PREFIX));
}

/**
 * Compresses/stores an uploaded video file in IndexedDB so multi-MB files do not
 * exhaust localStorage, returning a stable `idb://video-...` URI.
 */
export async function saveUploadedVideo(file: File): Promise<string> {
  const maxBytes = 25 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error('حجم الفيديو يتجاوز 25 ميغابايت، يرجى ضغط الفيديو قبل الرفع.');
  }

  let blobToSave: Blob = file;
  // Best-effort lightweight re-mux compression if canvas/MediaRecorder isn't needed;
  // preserve original file if small (< 12MB) to keep audio + sharp quality.
  if (file.size > 12 * 1024 * 1024 && typeof document !== 'undefined') {
    try {
      const compressed = await compressVideoBestEffort(file);
      if (compressed && compressed.size < file.size) {
        blobToSave = compressed;
      }
    } catch {
      // Fallback to original file blob inside IndexedDB
    }
  }

  const key = `video-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    store.put(blobToSave, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save video'));
  });

  return `${VIDEO_PREFIX}${key}`;
}

export async function resolveMediaUrl(uri: string): Promise<string> {
  if (!uri || !uri.startsWith(VIDEO_PREFIX)) {
    return uri;
  }
  const key = uri.slice(VIDEO_PREFIX.length);
  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return '';
    return URL.createObjectURL(blob);
  } catch {
    return '';
  }
}

export async function compressImageFile(file: File, maxDim = 900, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ratio = Math.min(maxDim / img.width, maxDim / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * ratio));
        canvas.height = Math.max(1, Math.round(img.height * ratio));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.readAsDataURL(file);
  });
}

/**
 * Saves a tall/vertical landing-page image scaled by width only (preserving full height)
 * inside IndexedDB so users can stack 10–30+ crisp Lightfunnels-style images without
 * exceeding localStorage's 5MB limit.
 */
export async function saveUploadedLandingImage(
  file: File,
  maxWidth = 1200,
  quality = 0.85
): Promise<string> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(file);
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (out) => resolve(out || file),
          'image/webp',
          quality
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

  try {
    const key = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Failed to store image'));
    });
    return `${VIDEO_PREFIX}${key}`;
  } catch {
    // Fallback to data URL when IndexedDB is unavailable
    return compressImageFile(file, 1000, 0.78);
  }
}

async function compressVideoBestEffort(file: File): Promise<Blob | null> {
  if (typeof MediaRecorder === 'undefined') return null;
  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : MediaRecorder.isTypeSupported('video/webm')
      ? 'video/webm'
      : '';
  if (!mimeType) return null;

  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    await new Promise<void>((res, rej) => {
      video.onloadedmetadata = () => res();
      video.onerror = () => rej(new Error('metadata'));
    });

    // Only attempt fast pass for very short clips (<= 25s) so UX stays responsive
    if (!Number.isFinite(video.duration) || video.duration > 25) {
      return null;
    }

    const canvas = document.createElement('canvas');
    const scale = Math.min(720 / (video.videoWidth || 720), 1);
    canvas.width = Math.max(320, Math.round((video.videoWidth || 720) * scale));
    canvas.height = Math.max(240, Math.round((video.videoHeight || 480) * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const stream = canvas.captureStream(24);
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 900_000,
    });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };

    const done = new Promise<Blob>((res) => {
      recorder.onstop = () => res(new Blob(chunks, { type: 'video/webm' }));
    });

    recorder.start(250);
    await video.play();

    let raf = 0;
    const draw = () => {
      if (!video.paused && !video.ended) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        raf = requestAnimationFrame(draw);
      }
    };
    raf = requestAnimationFrame(draw);

    await new Promise<void>((res) => {
      video.onended = () => res();
    });
    cancelAnimationFrame(raf);
    recorder.stop();
    return await done;
  } finally {
    URL.revokeObjectURL(url);
  }
}
