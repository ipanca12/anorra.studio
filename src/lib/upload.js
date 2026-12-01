import { supabase } from "@/lib/supabase";

const PRODUCT_BUCKET = "product-images";
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024; // sama dengan batas bucket di schema.sql

export function validateImage(file) {
  if (!ALLOWED.includes(file.type)) return "Format foto harus JPG, PNG, atau WebP.";
  return null;
}

// Foto dari HP bisa besar sekali. Kecilkan ke maks 1600px agar cepat diunggah & dimuat.
async function compressImage(file, maxSize = 1600) {
  if (file.size <= 800 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // PNG transparan jadi latar putih
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" });
  } catch {
    return file;
  }
}

// Unggah ke bucket Supabase. `folder` opsional (mis. nomor pesanan).
export async function uploadToBucket(bucket, file, folder = "") {
  const prepared = await compressImage(file);
  if (prepared.size > MAX_BYTES) throw new Error("Ukuran foto maksimal 5 MB.");

  const ext = prepared.type === "image/png" ? "png" : prepared.type === "image/webp" ? "webp" : "jpg";
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const path = folder ? `${folder}/${name}` : name;

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, prepared, { contentType: prepared.type, cacheControl: "31536000" });
  if (error) throw error;

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export const uploadProductImage = (file) => uploadToBucket(PRODUCT_BUCKET, file);

// Hapus file dari Storage berdasarkan URL publiknya (diam-diam gagal jika sudah tidak ada)
export async function removeFromBucket(bucket, url) {
  if (!url) return;
  const marker = `/${bucket}/`;
  const i = url.indexOf(marker);
  if (i < 0) return;
  const path = decodeURIComponent(url.slice(i + marker.length).split("?")[0]);
  await supabase.storage.from(bucket).remove([path]);
}

export const removeProductImage = (url) => removeFromBucket(PRODUCT_BUCKET, url);
