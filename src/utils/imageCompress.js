/**
 * Utilitas kompresi pas foto otomatis di sisi browser sebelum diunggah ke Supabase Storage.
 * - Mengubah ukuran gambar agar pas rasio pas foto (maks 600x800 px, tidak memperbesar gambar kecil)
 * - Mengonversi ke format WebP (atau JPEG fallback) dengan target ukuran <= 80 KB
 * - Menjaga kualitas tajam untuk tampilan kotak pas foto & cetak daftar kontingen sambil menghemat kuota Storage
 */
export async function compressPasFoto(
  file,
  { maxWidth = 600, maxHeight = 800, initialQuality = 0.82, maxTargetBytes = 95 * 1024 } = {}
) {
  if (!file) throw new Error('File gambar tidak ditemukan.');

  const incomingType = String(file.type || '').toLowerCase();
  const incomingName = String(file.name || '').toLowerCase();
  const isWebpFile = incomingType === 'image/webp' || incomingName.endsWith('.webp');

  // Fast-path: file WebP yang ukurannya sudah ringan langsung dipakai tanpa decode Canvas
  if (isWebpFile && file.size <= maxTargetBytes) {
    return {
      file,
      blob: file,
      mimeType: 'image/webp',
      width: maxWidth,
      height: maxHeight,
      sizeBytes: file.size,
      sizeKb: Math.max(1, Math.round(file.size / 1024)),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  let canvas = null;
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      const timeoutId = setTimeout(() => {
        reject(new Error('Waktu memuat gambar habis. Coba ulangi atau pilih file lain.'));
      }, 12000);
      el.onload = () => {
        clearTimeout(timeoutId);
        resolve(el);
      };
      el.onerror = () => {
        clearTimeout(timeoutId);
        reject(new Error('File gambar tidak dapat dibaca. Gunakan JPG, PNG, atau WebP.'));
      };
      el.src = objectUrl;
    });

    let targetW = img.naturalWidth || img.width;
    let targetH = img.naturalHeight || img.height;

    const ratio = Math.min(maxWidth / targetW, maxHeight / targetH, 1);
    targetW = Math.max(1, Math.round(targetW * ratio));
    targetH = Math.max(1, Math.round(targetH * ratio));

    canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung kompresi gambar Canvas.');
    }

    // Latar belakang putih agar PNG transparan tidak menjadi hitam saat dikonversi
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const encode = (mime, q) =>
      new Promise((resolve) => {
        canvas.toBlob((blob) => resolve(blob), mime, q);
      });

    // Uji dukungan WebP; fallback ke JPEG jika browser tidak mendukung WebP
    let mimeType = 'image/webp';
    let blob = await encode('image/webp', initialQuality);
    if (!blob || blob.type !== 'image/webp') {
      mimeType = 'image/jpeg';
      blob = await encode('image/jpeg', initialQuality);
    }

    // Jika masih lebih besar dari target (~95 KB), turunkan kualitas perlahan agar tetap tajam
    let quality = initialQuality;
    while (blob && blob.size > maxTargetBytes && quality > 0.45) {
      quality = Number((quality - 0.1).toFixed(2));
      const nextBlob = await encode(mimeType, quality);
      if (nextBlob) blob = nextBlob;
      else break;
    }

    if (!blob) {
      throw new Error('Gagal mengompresi gambar.');
    }

    const ext = mimeType === 'image/webp' ? 'webp' : 'jpg';
    const baseName = String(file.name || 'pas-foto').replace(/\.[^.]+$/, '');
    const compressedFile = new File([blob], `${baseName}.${ext}`, { type: mimeType });

    return {
      file: compressedFile,
      blob,
      mimeType,
      width: targetW,
      height: targetH,
      sizeBytes: blob.size,
      sizeKb: Math.max(1, Math.round(blob.size / 1024)),
    };
  } finally {
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
    }
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Kompresi otomatis berkas berbentuk foto/scan gambar (JPG/PNG/WebP) agar upload jauh lebih cepat
 * namun teks dokumen tetap tajam dan mudah dibaca (maks 1800px, target ~350 KB).
 * File non-gambar (PDF, DOC, DOCX) maupun WebP yang sudah ringan langsung dikembalikan tanpa diubah.
 */
export async function compressDocumentImageIfNeeded(
  file,
  { maxDim = 1800, minSizeToCompress = 320 * 1024, maxTargetBytes = 420 * 1024 } = {}
) {
  if (!file) return file;
  const type = String(file.type || '').toLowerCase();
  const name = String(file.name || '').toLowerCase();
  const isWebp = type === 'image/webp' || name.endsWith('.webp');
  if (isWebp && file.size <= maxTargetBytes) {
    return file;
  }
  const isCompressibleImage =
    type === 'image/jpeg' || type === 'image/jpg' || type === 'image/png' || isWebp;
  if (!isCompressibleImage || file.size <= minSizeToCompress) {
    return file;
  }

  try {
    const res = await compressPasFoto(file, {
      maxWidth: maxDim,
      maxHeight: maxDim,
      initialQuality: 0.84,
      maxTargetBytes,
    });
    return res.file && res.file.size < file.size ? res.file : file;
  } catch {
    return file;
  }
}

