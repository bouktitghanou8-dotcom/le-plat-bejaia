"use client";

import { useRef, useState } from "react";

const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024; // 2 Mo avant compression
const MAX_WIDTH = 800;

/**
 * Champ d'upload d'image avec preview et compression côté client.
 * Conserve un champ texte d'URL externe en parallèle: l'utilisateur peut
 * coller une URL OU charger un fichier (qui remplit le même state via data URL).
 *
 * Props:
 *  - value: string (URL externe ou data URL)
 *  - onChange: (string) => void
 *  - label: string (libellé du champ URL)
 *  - id: string (id de base, suffixé pour file input et preview)
 */
export default function ImageUploadField({ value, onChange, label, id }) {
  const fileInputRef = useRef(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleFile(file) {
    setError(null);
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Format non supporté.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("Image trop volumineuse (max 2 Mo).");
      return;
    }
    setLoading(true);
    try {
      const dataUrl = await readAndCompress(file);
      onChange(dataUrl);
    } catch (err) {
      console.error(err);
      setError("Impossible de lire le fichier.");
    } finally {
      setLoading(false);
    }
  }

  function clearImage() {
    onChange("");
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="md:col-span-4 grid gap-2">
      <input
        className="border rounded p-2"
        type="text"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
      />
      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor={`${id}-file`}
          className="inline-flex items-center gap-2 px-3 py-2 rounded bg-surface-container-low border border-outline-variant text-on-surface-variant font-label-bold cursor-pointer hover:bg-surface-container"
        >
          {loading ? "Chargement..." : "Charger une photo"}
        </label>
        <input
          id={`${id}-file`}
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        <span className="text-on-surface-variant text-sm">
          Choisir un fichier (jpg, png, webp — max 2 Mo)
        </span>
        {value ? (
          <button
            type="button"
            onClick={clearImage}
            className="text-sm text-error underline"
          >
            Retirer
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-error text-sm">{error}</p>
      ) : null}
      {value ? (
        <div>
          <p className="text-on-surface-variant text-sm mb-1">Aperçu</p>
          <img
            src={value}
            alt="Aperçu"
            className="h-32 w-32 object-cover rounded border border-outline-variant"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

function readAndCompress(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error("read error"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("decode error"));
      img.onload = () => {
        try {
          const ratio = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
          const w = Math.round(img.width * ratio);
          const h = Math.round(img.height * ratio);
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          // JPEG ~0.8 donne un bon compromis taille/qualité pour des photos.
          // On garde le PNG pour les sources transparentes.
          const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
          const quality = outType === "image/jpeg" ? 0.8 : undefined;
          const dataUrl = canvas.toDataURL(outType, quality);
          resolve(dataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
