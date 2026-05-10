"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

export default function AvisPage() {
  const { restaurantId } = useParams();
  const router = useRouter();

  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [hasExisting, setHasExisting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadInitial() {
      if (!restaurantId) return;
      try {
        // Charger les avis existants pour pré-remplir si l'utilisateur a déjà donné son avis.
        const [reviewsRes, meRes] = await Promise.all([
          fetch(`/api/restaurants/${restaurantId}/reviews`, {
            cache: "no-store",
          }),
          fetch(`/api/auth/me`, { cache: "no-store" }).catch(() => null),
        ]);

        if (cancelled) return;

        let me = null;
        if (meRes && meRes.ok) {
          me = await meRes.json().catch(() => null);
        }

        if (reviewsRes.ok) {
          const data = await reviewsRes.json();
          const userId = me?.id ?? me?.user?.id ?? null;
          if (userId && Array.isArray(data.reviews)) {
            const mine = data.reviews.find((r) => r.client_id === userId);
            if (mine) {
              setRating(Number(mine.rating) || 0);
              setComment(mine.comment || "");
              setHasExisting(true);
            }
          }
        }

        // Récupérer le nom du restaurant pour l'afficher dans le titre.
        const restRes = await fetch(`/api/restaurants`, { cache: "no-store" });
        if (restRes.ok) {
          const list = await restRes.json().catch(() => []);
          const r = Array.isArray(list)
            ? list.find((x) => Number(x.id) === Number(restaurantId))
            : null;
          if (r && !cancelled) setRestaurantName(r.name || "");
        }
      } catch {
        // silencieux : la page reste utilisable
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadInitial();
    return () => {
      cancelled = true;
    };
  }, [restaurantId]);

  async function onSubmit(e) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!rating || rating < 1 || rating > 5) {
      setErrorMsg("Veuillez sélectionner une note entre 1 et 5 étoiles.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/restaurants/${restaurantId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: Number(rating),
          comment: comment.trim() || null,
        }),
      });

      if (res.status === 401) {
        setErrorMsg(
          "Vous devez être connecté(e) en tant que client pour laisser un avis."
        );
        setSubmitting(false);
        setTimeout(() => router.push("/connexion"), 1500);
        return;
      }

      if (res.status === 403) {
        setErrorMsg("Seuls les clients peuvent laisser un avis.");
        setSubmitting(false);
        return;
      }

      if (res.status === 404) {
        setErrorMsg("Ce restaurant est introuvable.");
        setSubmitting(false);
        return;
      }

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(data?.message || "Erreur lors de l'envoi de l'avis.");
        setSubmitting(false);
        return;
      }

      setSuccessMsg(
        data?.message || "Merci ! Votre avis a bien été enregistré."
      );
      setHasExisting(true);
      setSubmitting(false);

      // Redirection vers la fiche restaurant après quelques secondes.
      setTimeout(() => {
        router.push(`/restaurants/${restaurantId}`);
      }, 2200);
    } catch {
      setErrorMsg("Impossible de joindre le serveur. Réessayez plus tard.");
      setSubmitting(false);
    }
  }

  const displayRating = hover || rating;

  return (
    <main className="pt-24 pb-12 max-w-2xl mx-auto px-6">
      <div className="mb-xl">
        <Link
          href={`/restaurants/${restaurantId}`}
          className="text-sm text-on-surface-variant hover:text-primary inline-flex items-center gap-1 mb-md"
        >
          <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
            arrow_back
          </span>
          Retour au restaurant
        </Link>
        <h1 className="font-headline-xl text-headline-xl mb-sm">
          {hasExisting ? "Modifier votre avis" : "Laissez un avis"}
        </h1>
        <p className="text-body-lg text-on-surface-variant">
          {restaurantName
            ? `Partagez votre expérience chez ${restaurantName}.`
            : "Partagez votre expérience avec les autres gourmands."}
        </p>
      </div>

      <div className="bg-white rounded-xl shadow-md border border-surface-variant p-xl">
        {loading ? (
          <p className="text-on-surface-variant">Chargement…</p>
        ) : (
          <form className="space-y-lg" onSubmit={onSubmit}>
            <input
              type="hidden"
              name="restaurantId"
              value={restaurantId || ""}
            />
            <div>
              <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
                Note
              </label>
              <div className="flex gap-2" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    onMouseEnter={() => setHover(n)}
                    className="text-3xl transition-transform hover:scale-110"
                    aria-label={`${n} étoile${n > 1 ? "s" : ""}`}
                    disabled={submitting}
                  >
                    <span
                      className="material-symbols-outlined"
                      style={{
                        fontVariationSettings:
                          displayRating >= n ? "'FILL' 1" : "'FILL' 0",
                        color: displayRating >= n ? "#f59e0b" : "#9ca3af",
                        fontSize: 36,
                      }}
                    >
                      star
                    </span>
                  </button>
                ))}
              </div>
              {rating === 0 && !successMsg && (
                <p className="text-xs text-on-surface-variant mt-xs">
                  Cliquez sur une étoile pour donner votre note.
                </p>
              )}
            </div>

            <div>
              <label className="block font-label-bold text-label-bold text-on-surface-variant mb-xs">
                Commentaire (optionnel)
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={5}
                maxLength={1000}
                disabled={submitting}
                className="w-full bg-gray-50 border border-gray-200 rounded-lg px-md py-3 focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-60"
                placeholder="Qu'avez-vous pensé de votre expérience ?"
              />
              <p className="text-xs text-on-surface-variant mt-xs text-right">
                {comment.length}/1000
              </p>
            </div>

            {errorMsg && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-md py-3 text-sm">
                {errorMsg}
              </div>
            )}

            {successMsg ? (
              <div className="bg-green-50 border border-green-200 text-green-800 rounded-lg px-md py-3 text-sm">
                {successMsg}{" "}
                <Link
                  href={`/restaurants/${restaurantId}`}
                  className="underline font-label-bold"
                >
                  Retour au restaurant
                </Link>
              </div>
            ) : (
              <button
                type="submit"
                disabled={submitting || rating === 0}
                className="w-full bg-primary-container text-white rounded-xl py-md font-label-bold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary transition-colors"
              >
                {submitting
                  ? "Envoi…"
                  : hasExisting
                    ? "Mettre à jour mon avis"
                    : "Envoyer mon avis"}
              </button>
            )}
          </form>
        )}
      </div>
    </main>
  );
}
