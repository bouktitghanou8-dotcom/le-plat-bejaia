"use client";

import { useEffect, useMemo, useRef, useState } from "react";

// Algorithme de Luhn pour valider un numéro de carte
function luhnCheck(num) {
  const digits = num.replace(/\D/g, "");
  if (digits.length < 12) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (alt) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}

function formatCardNumber(value) {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(.{4})/g, "$1 ").trim();
}

function formatExpiry(value) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return digits.slice(0, 2) + "/" + digits.slice(2);
}

function isValidName(name) {
  if (!name.trim()) return false;
  // Lettres (avec accents), espaces, tirets, apostrophes
  return /^[A-Za-zÀ-ÖØ-öø-ÿ' \-]+$/.test(name.trim());
}

function isValidExpiry(value) {
  const m = value.match(/^(\d{2})\/(\d{2})$/);
  if (!m) return false;
  const month = parseInt(m[1], 10);
  const year = parseInt(m[2], 10);
  if (isNaN(month) || isNaN(year)) return false;
  if (month < 1 || month > 12) return false;
  // Année courante en 2 chiffres + mois courant
  const now = new Date();
  const curYear = now.getFullYear() % 100;
  const curMonth = now.getMonth() + 1;
  if (year < curYear) return false;
  if (year === curYear && month < curMonth) return false;
  return true;
}

function isValidCvv(value) {
  return /^\d{3,4}$/.test(value);
}

export default function CardPaymentModal({
  open,
  onClose,
  onConfirm,
  pending,
  apiError,
}) {
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [touched, setTouched] = useState({
    number: false,
    name: false,
    expiry: false,
    cvv: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const overlayRef = useRef(null);
  const firstInputRef = useRef(null);

  // Reset à l'ouverture
  useEffect(() => {
    if (open) {
      setNumber("");
      setName("");
      setExpiry("");
      setCvv("");
      setTouched({ number: false, name: false, expiry: false, cvv: false });
      setSubmitAttempted(false);
      // focus sur le premier champ après l'animation d'entrée
      const t = setTimeout(() => {
        if (firstInputRef.current) firstInputRef.current.focus();
      }, 50);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Échap pour fermer + bloquer le scroll d'arrière-plan
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === "Escape" && !pending) {
        onClose();
      }
    }
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, pending, onClose]);

  const errors = useMemo(() => {
    const e = {};
    const digits = number.replace(/\s/g, "");
    if (!digits) e.number = "Le numéro de carte est requis.";
    else if (digits.length !== 16)
      e.number = "Le numéro doit contenir 16 chiffres.";
    else if (!luhnCheck(digits))
      e.number = "Numéro de carte invalide.";

    if (!name.trim()) e.name = "Le nom du titulaire est requis.";
    else if (!isValidName(name))
      e.name = "Le nom contient des caractères invalides.";

    if (!expiry) e.expiry = "La date d'expiration est requise.";
    else if (!/^\d{2}\/\d{2}$/.test(expiry))
      e.expiry = "Format attendu MM/AA.";
    else if (!isValidExpiry(expiry))
      e.expiry = "Date d'expiration invalide ou dépassée.";

    if (!cvv) e.cvv = "Le CVV est requis.";
    else if (!isValidCvv(cvv))
      e.cvv = "Le CVV doit contenir 3 ou 4 chiffres.";

    return e;
  }, [number, name, expiry, cvv]);

  const isValid = Object.keys(errors).length === 0;

  function handleSubmit(e) {
    e.preventDefault();
    setSubmitAttempted(true);
    setTouched({ number: true, name: true, expiry: true, cvv: true });
    if (!isValid) return;
    console.log("Paiement simulé validé");
    onConfirm();
  }

  function handleOverlayClick(e) {
    if (pending) return;
    if (e.target === overlayRef.current) {
      onClose();
    }
  }

  if (!open) return null;

  const showErr = (field) => (touched[field] || submitAttempted) && errors[field];
  const previewNumber = number || "•••• •••• •••• ••••";
  const previewName = name.trim() || "NOM DU TITULAIRE";
  const previewExpiry = expiry || "MM/AA";

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm transition-opacity duration-200 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-modal-title"
    >
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95) translateY(8px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.2s ease-out;
        }
        .animate-scale-in {
          animation: scaleIn 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
      <div
        className="bg-surface-container-lowest rounded-xl shadow-2xl border border-surface-variant w-full max-w-lg max-h-[95vh] overflow-y-auto animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-lg border-b border-surface-variant flex items-center justify-between sticky top-0 bg-surface-container-lowest z-10">
          <div className="flex items-center gap-sm">
            <span className="material-symbols-outlined text-primary">
              credit_card
            </span>
            <h2
              id="card-modal-title"
              className="font-headline-md text-headline-md text-on-surface"
            >
              Paiement par carte
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Fermer"
            className="text-on-surface-variant hover:text-on-surface transition disabled:opacity-50"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="p-lg">
          {/* Aperçu carte */}
          <div className="relative mb-lg rounded-xl p-lg text-white shadow-xl overflow-hidden"
               style={{
                 background:
                   "linear-gradient(135deg, #a04100 0%, #ff6b00 60%, #ffb693 100%)",
                 minHeight: "180px",
               }}
          >
            <div className="absolute inset-0 opacity-20"
                 style={{
                   backgroundImage:
                     "radial-gradient(circle at 80% 20%, rgba(255,255,255,0.4) 0%, transparent 40%)",
                 }}
            />
            <div className="relative z-10 flex flex-col h-full justify-between gap-lg">
              <div className="flex items-center justify-between">
                <div className="w-10 h-7 rounded bg-yellow-300/80 shadow-inner" />
                <span className="material-symbols-outlined text-2xl">
                  contactless
                </span>
              </div>
              <div className="font-mono text-xl tracking-widest break-all">
                {previewNumber}
              </div>
              <div className="flex items-end justify-between text-xs uppercase">
                <div>
                  <div className="opacity-70 text-[10px] mb-1">Titulaire</div>
                  <div className="font-semibold tracking-wide truncate max-w-[200px]">
                    {previewName}
                  </div>
                </div>
                <div className="text-right">
                  <div className="opacity-70 text-[10px] mb-1">Expire</div>
                  <div className="font-semibold tracking-wide">
                    {previewExpiry}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-md" noValidate>
            <div>
              <label
                htmlFor="cc-number"
                className="font-label-bold text-label-bold mb-2 block text-on-surface-variant"
              >
                Numéro de carte
              </label>
              <input
                id="cc-number"
                ref={firstInputRef}
                type="text"
                inputMode="numeric"
                autoComplete="cc-number"
                value={number}
                onChange={(e) => setNumber(formatCardNumber(e.target.value))}
                onBlur={() => setTouched((t) => ({ ...t, number: true }))}
                placeholder="1234 5678 9012 3456"
                className="w-full bg-surface-container-low border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md tracking-wider"
                aria-invalid={!!showErr("number")}
                aria-describedby={showErr("number") ? "cc-number-err" : undefined}
              />
              {showErr("number") && (
                <p id="cc-number-err" className="mt-1 text-sm text-red-600">
                  {errors.number}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="cc-name"
                className="font-label-bold text-label-bold mb-2 block text-on-surface-variant"
              >
                Nom du titulaire
              </label>
              <input
                id="cc-name"
                type="text"
                autoComplete="cc-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                placeholder="Comme inscrit sur la carte"
                className="w-full bg-surface-container-low border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
                aria-invalid={!!showErr("name")}
                aria-describedby={showErr("name") ? "cc-name-err" : undefined}
              />
              {showErr("name") && (
                <p id="cc-name-err" className="mt-1 text-sm text-red-600">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-md">
              <div>
                <label
                  htmlFor="cc-exp"
                  className="font-label-bold text-label-bold mb-2 block text-on-surface-variant"
                >
                  Expiration (MM/AA)
                </label>
                <input
                  id="cc-exp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-exp"
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  onBlur={() => setTouched((t) => ({ ...t, expiry: true }))}
                  placeholder="MM/AA"
                  className="w-full bg-surface-container-low border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md tracking-wider"
                  aria-invalid={!!showErr("expiry")}
                  aria-describedby={showErr("expiry") ? "cc-exp-err" : undefined}
                />
                {showErr("expiry") && (
                  <p id="cc-exp-err" className="mt-1 text-sm text-red-600">
                    {errors.expiry}
                  </p>
                )}
              </div>
              <div>
                <label
                  htmlFor="cc-cvv"
                  className="font-label-bold text-label-bold mb-2 block text-on-surface-variant"
                >
                  CVV
                </label>
                <input
                  id="cc-cvv"
                  type="text"
                  inputMode="numeric"
                  autoComplete="cc-csc"
                  value={cvv}
                  onChange={(e) =>
                    setCvv(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                  onBlur={() => setTouched((t) => ({ ...t, cvv: true }))}
                  placeholder="123"
                  className="w-full bg-surface-container-low border-outline-variant rounded-lg px-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md tracking-wider"
                  aria-invalid={!!showErr("cvv")}
                  aria-describedby={showErr("cvv") ? "cc-cvv-err" : undefined}
                />
                {showErr("cvv") && (
                  <p id="cc-cvv-err" className="mt-1 text-sm text-red-600">
                    {errors.cvv}
                  </p>
                )}
              </div>
            </div>

            {apiError && (
              <p
                className="text-sm text-red-600 bg-error-container/30 border border-red-200 rounded-lg px-md py-2"
                role="alert"
              >
                {apiError}
              </p>
            )}

            <div className="flex items-center gap-sm text-label-sm text-on-surface-variant pt-2">
              <span className="material-symbols-outlined text-base">lock</span>
              <span>
                Connexion sécurisée — vos informations ne sont pas conservées.
              </span>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-sm pt-md">
              <button
                type="button"
                onClick={onClose}
                disabled={pending}
                className="flex-1 bg-surface-container-low text-on-surface border border-surface-variant hover:bg-surface-container transition-all rounded-lg py-3 font-label-bold disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={!isValid || pending}
                className="flex-1 bg-primary-container text-white hover:bg-primary transition-all rounded-lg py-3 font-label-bold shadow-lg active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {pending
                  ? "Traitement…"
                  : `Confirmer le paiement`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
