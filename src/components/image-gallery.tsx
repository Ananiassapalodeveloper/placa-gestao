"use client";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/* eslint-disable @next/next/no-img-element */
export function ImageGallery({ images }: { images: string[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {images.map((src, i) => (
          <button key={i} type="button" onClick={() => setOpen(i)} className="group relative overflow-hidden rounded-lg border focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none">
            <img src={src} alt={`Foto ${i + 1}`} className="aspect-[3/2] w-full object-cover transition-transform group-hover:scale-105" />
            <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">Foto {i + 1}</span>
          </button>
        ))}
      </div>
      <Dialog open={open !== null} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogTitle>Foto {open !== null ? open + 1 : ""} de {images.length}</DialogTitle>
          <DialogDescription>Procure texto, letreiros, moradas, contactos ou QR codes antes de publicar.</DialogDescription>
          {open !== null && <img src={images[open]} alt={`Foto ${open + 1}`} className="w-full rounded-md" />}
        </DialogContent>
      </Dialog>
    </>
  );
}
