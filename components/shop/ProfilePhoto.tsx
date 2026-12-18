"use client";

import { useRef, useState } from "react";
import { Camera, LoaderCircle } from "lucide-react";
import Avatar from "@/components/shop/Avatar";
import { useStore } from "@/context/StoreContext";

const SIZE = 400;

/** Crops the photo to a centred square and shrinks it to 400 × 400 before upload. */
async function squareCrop(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = Math.min(SIZE, side);
  canvas.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.86));
  if (!blob) throw new Error("Couldn't read that photo.");
  return blob;
}

export default function ProfilePhoto({ name, avatar }: { name: string; avatar?: string }) {
  const { refreshCustomer, notify } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return notify("Please choose a photo", undefined, "error");
    setBusy(true);
    try {
      const blob = await squareCrop(file).catch(() => file);
      const form = new FormData();
      form.append("file", new File([blob], "avatar.webp", { type: blob.type || file.type }));
      const r = await fetch("/api/account/avatar", { method: "POST", body: form });
      const d = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) throw new Error(d.error || "Upload failed.");
      await refreshCustomer();
      notify("Profile photo updated");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Upload failed.", undefined, "error");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    const r = await fetch("/api/account/avatar", { method: "DELETE" }).catch(() => null);
    if (r?.ok) {
      await refreshCustomer();
      notify("Profile photo removed");
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label={avatar ? "Change profile photo" : "Add profile photo"}
        className="group relative rounded-full ring-2 ring-white/20 transition hover:ring-aura-terracotta focus-visible:ring-aura-terracotta"
      >
        <Avatar name={name} src={avatar} className="h-16 w-16 text-2xl sm:h-20 sm:w-20 sm:text-3xl" />
        <span className="absolute -bottom-0.5 -right-0.5 grid h-7 w-7 place-items-center rounded-full bg-white text-aura-emerald shadow ring-2 ring-aura-deep">
          {busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />}
        </span>
      </button>
      {avatar && !busy && (
        <button type="button" onClick={remove} className="text-[11px] font-medium text-white/60 hover:text-white">
          Remove
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          upload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
