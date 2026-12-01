"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import { uploadToBucket, validateImage } from "@/lib/upload";
import { btnDark } from "@/components/formStyles";

export default function PaymentProofUpload({ orderNumber, hasProof, onDone }) {
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  function onPick(e) {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    const problem = validateImage(picked);
    if (problem) return setError(problem);
    setError("");
    setFile(picked);
  }

  async function submit() {
    if (!file) return setError("Pilih foto bukti transfer dulu.");
    setError("");
    setUploading(true);
    try {
      const { url } = await uploadToBucket("payment-proofs", file, orderNumber);
      const { data, error: rpcError } = await supabase.rpc("submit_payment_proof", {
        p_order_number: orderNumber,
        p_url: url,
      });
      if (rpcError) throw rpcError;
      if (!data) throw new Error("Pesanan ini sudah tidak bisa diubah.");
      setFile(null);
      onDone();
    } catch (e) {
      setError(e?.message || "Gagal mengunggah bukti transfer. Coba lagi.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em]">
        {hasProof ? "Ganti Bukti Transfer" : "Upload Bukti Transfer"}
      </h3>

      <label className="flex cursor-pointer flex-col items-center justify-center border-2 border-dashed border-line px-6 py-8 text-center hover:border-ink">
        {preview ? (
          <img src={preview} alt="Pratinjau bukti transfer" className="max-h-64 object-contain" />
        ) : (
          <>
            <span className="text-[13px] font-medium">Pilih foto atau screenshot bukti transfer</span>
            <span className="mt-1 text-[12px] text-soft">JPG, PNG, atau WebP</span>
          </>
        )}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onPick} />
      </label>

      {error && (
        <p role="alert" className="mt-3 text-[13px] text-sale">
          {error}
        </p>
      )}

      <button type="button" onClick={submit} disabled={!file || uploading} className={`${btnDark} mt-4 w-full`}>
        {uploading ? "Mengunggah…" : "Kirim Bukti Transfer"}
      </button>
    </div>
  );
}
