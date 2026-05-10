"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const ACCEPTED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_WIDTH = 512;

const ROLE_LABELS = {
  client: "Client",
  admin: "Administrateur",
  restaurateur: "Restaurateur",
};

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
          const outType = file.type === "image/png" ? "image/png" : "image/jpeg";
          const quality = outType === "image/jpeg" ? 0.85 : undefined;
          resolve(canvas.toDataURL(outType, quality));
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function formatJoinDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function ProfileForm({ initialUser }) {
  const router = useRouter();
  const fileInputRef = useRef(null);
  const [user, setUser] = useState(initialUser);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    name: initialUser?.name || "",
    email: initialUser?.email || "",
    phone: initialUser?.phone || "",
    avatar_url: initialUser?.avatar_url || "",
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState(null);
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [pwdError, setPwdError] = useState(null);
  const [showPwdSection, setShowPwdSection] = useState(false);

  function startEditing() {
    setDraft({
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
      avatar_url: user?.avatar_url || "",
    });
    setPwd({ current: "", next: "", confirm: "" });
    setShowPwdSection(false);
    setPwdError(null);
    setError(null);
    setSuccess(null);
    setAvatarError(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setError(null);
    setAvatarError(null);
    setPwdError(null);
    setPwd({ current: "", next: "", confirm: "" });
    setShowPwdSection(false);
  }

  async function handleAvatarFile(file) {
    setAvatarError(null);
    if (!file) return;
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setAvatarError("Format non supporté (JPG, PNG ou WebP).");
      return;
    }
    if (file.size > MAX_BYTES) {
      setAvatarError("Image trop volumineuse (max 2 Mo).");
      return;
    }
    setAvatarUploading(true);
    try {
      const dataUrl = await readAndCompress(file);
      setDraft((d) => ({ ...d, avatar_url: dataUrl }));
    } catch (err) {
      console.error(err);
      setAvatarError("Impossible de lire le fichier.");
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  function removeAvatar() {
    setDraft((d) => ({ ...d, avatar_url: "" }));
    setAvatarError(null);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setPwdError(null);

    const payload = {};
    if (draft.name !== user?.name) payload.name = draft.name.trim();
    if (draft.email !== user?.email) payload.email = draft.email.trim();
    if ((draft.phone || "") !== (user?.phone || "")) payload.phone = draft.phone.trim();
    if ((draft.avatar_url || "") !== (user?.avatar_url || ""))
      payload.avatar_url = draft.avatar_url || null;

    const wantsPwdChange =
      showPwdSection && (pwd.current || pwd.next || pwd.confirm);
    if (wantsPwdChange) {
      if (!pwd.current) {
        setPwdError("Veuillez saisir votre mot de passe actuel.");
        return;
      }
      if (!pwd.next || pwd.next.length < 6) {
        setPwdError("Le nouveau mot de passe doit faire au moins 6 caractères.");
        return;
      }
      if (pwd.next !== pwd.confirm) {
        setPwdError("Les deux nouveaux mots de passe ne correspondent pas.");
        return;
      }
      payload.currentPassword = pwd.current;
      payload.newPassword = pwd.next;
    }

    if (Object.keys(payload).length === 0) {
      setEditing(false);
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (wantsPwdChange && /mot de passe/i.test(data.message || "")) {
          setPwdError(data.message);
        } else {
          setError(data.message || "Impossible de mettre à jour le profil.");
        }
        setPending(false);
        return;
      }
      setUser(data.user);
      setEditing(false);
      setPwd({ current: "", next: "", confirm: "" });
      setShowPwdSection(false);
      setSuccess(
        wantsPwdChange
          ? "Profil et mot de passe mis à jour avec succès."
          : "Profil mis à jour avec succès."
      );
      router.refresh();
    } catch (err) {
      console.error(err);
      setError("Erreur réseau. Veuillez réessayer.");
    } finally {
      setPending(false);
    }
  }

  const displayedAvatar = editing ? draft.avatar_url : user?.avatar_url;
  const initials = getInitials(user?.name);
  const roleLabel = ROLE_LABELS[user?.role] || user?.role || "";

  return (
    <div>
      <section className="relative rounded-xl overflow-hidden shadow-md border border-surface-variant mb-lg">
        <div
          className="h-40 relative"
          style={{
            background:
              "linear-gradient(135deg, #a04100 0%, #ff6b00 50%, #ffb693 100%)",
          }}
        >
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle at 80% 30%, rgba(255,255,255,0.5) 0%, transparent 45%), radial-gradient(circle at 15% 75%, rgba(255,255,255,0.3) 0%, transparent 40%)",
            }}
          />
        </div>
        <div className="bg-surface-container-lowest px-lg pt-0 pb-lg">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-md -mt-16">
            <div className="flex flex-col md:flex-row md:items-end gap-md">
              <div className="relative inline-block">
                <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary to-primary-container border-4 border-surface-container-lowest shadow-xl overflow-hidden flex items-center justify-center text-white font-headline-xl text-headline-xl">
                  {displayedAvatar ? (
                    <img
                      src={displayedAvatar}
                      alt="Photo de profil"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                {editing && (
                  <>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={avatarUploading}
                      aria-label="Modifier la photo"
                      className="absolute bottom-0 right-0 w-10 h-10 rounded-full bg-primary-container text-white shadow-lg hover:bg-primary transition-all flex items-center justify-center active:scale-95 disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: 20 }}>
                        {avatarUploading ? "hourglass_top" : "photo_camera"}
                      </span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => handleAvatarFile(e.target.files?.[0])}
                    />
                  </>
                )}
              </div>
              <div className="md:pb-2">
                <h1 className="font-headline-lg text-headline-lg text-on-surface">
                  {user?.name || "Mon profil"}
                </h1>
                <div className="flex items-center gap-sm flex-wrap text-on-surface-variant text-body-md mt-xs">
                  {roleLabel && (
                    <span className="inline-flex items-center gap-xs px-md py-xs rounded-full bg-primary-fixed text-on-primary-fixed-variant font-label-bold text-label-sm">
                      <span className="material-symbols-outlined" style={{ fontSize: 14 }}>
                        verified_user
                      </span>
                      {roleLabel}
                    </span>
                  )}
                  {user?.created_at && (
                    <span className="text-label-sm">
                      Membre depuis {formatJoinDate(user.created_at)}
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="md:pb-2">
              {!editing ? (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-sm px-lg py-sm bg-primary-container text-white rounded-xl font-label-bold hover:bg-primary transition-all active:scale-95 shadow-md"
                >
                  <span className="material-symbols-outlined">edit</span>
                  Modifier
                </button>
              ) : null}
            </div>
          </div>
          {editing && avatarError && (
            <p className="text-error text-sm mt-md">{avatarError}</p>
          )}
          {editing && draft.avatar_url && (
            <button
              type="button"
              onClick={removeAvatar}
              className="text-error text-label-bold hover:underline mt-md inline-flex items-center gap-xs"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 18 }}>
                delete
              </span>
              Retirer la photo
            </button>
          )}
        </div>
      </section>

      <section className="bg-surface-container-lowest rounded-xl shadow-md border border-surface-variant p-xl">
        <div className="flex items-center gap-sm mb-lg">
          <span className="material-symbols-outlined text-primary">person</span>
          <h2 className="font-headline-md text-headline-md">
            Informations personnelles
          </h2>
        </div>

        {success && (
          <div className="mb-md flex items-center gap-sm bg-green-50 border border-green-200 text-green-800 rounded-lg px-md py-sm" role="status">
            <span className="material-symbols-outlined">check_circle</span>
            <span className="font-label-bold text-label-sm">{success}</span>
          </div>
        )}
        {error && (
          <div className="mb-md flex items-center gap-sm bg-error-container border border-error/20 text-on-error-container rounded-lg px-md py-sm" role="alert">
            <span className="material-symbols-outlined">error</span>
            <span className="font-label-bold text-label-sm">{error}</span>
          </div>
        )}

        <form onSubmit={onSubmit} className="space-y-md">
          <div>
            <label
              htmlFor="profile-name"
              className="block font-label-bold text-label-bold text-on-surface-variant mb-xs"
            >
              Nom complet
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
                badge
              </span>
              <input
                id="profile-name"
                type="text"
                value={editing ? draft.name : user?.name || ""}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                disabled={!editing || pending}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md disabled:bg-surface-container-low disabled:text-on-surface"
                required
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="block font-label-bold text-label-bold text-on-surface-variant mb-xs"
            >
              Email
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
                mail
              </span>
              <input
                id="profile-email"
                type="email"
                value={editing ? draft.email : user?.email || ""}
                onChange={(e) => setDraft((d) => ({ ...d, email: e.target.value }))}
                disabled={!editing || pending}
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md disabled:bg-surface-container-low disabled:text-on-surface"
                required
              />
            </div>
            {editing && (
              <p className="text-label-sm text-on-surface-variant mt-xs">
                Cet email sert également à vous connecter.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="profile-phone"
              className="block font-label-bold text-label-bold text-on-surface-variant mb-xs"
            >
              Téléphone
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
                call
              </span>
              <input
                id="profile-phone"
                type="tel"
                value={editing ? draft.phone : user?.phone || ""}
                onChange={(e) => setDraft((d) => ({ ...d, phone: e.target.value }))}
                disabled={!editing || pending}
                placeholder="0555 12 34 56"
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md disabled:bg-surface-container-low disabled:text-on-surface"
              />
            </div>
          </div>

          {editing && (
            <div className="pt-md border-t border-surface-variant">
              {!showPwdSection ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowPwdSection(true);
                    setPwdError(null);
                  }}
                  className="inline-flex items-center gap-sm text-primary font-label-bold hover:underline"
                >
                  <span className="material-symbols-outlined">lock</span>
                  Changer mon mot de passe
                </button>
              ) : (
                <div className="space-y-md">
                  <div className="flex items-center justify-between gap-sm">
                    <div className="flex items-center gap-sm">
                      <span className="material-symbols-outlined text-primary">
                        lock
                      </span>
                      <h3 className="font-headline-md text-headline-md">
                        Changer mon mot de passe
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPwdSection(false);
                        setPwd({ current: "", next: "", confirm: "" });
                        setPwdError(null);
                      }}
                      disabled={pending}
                      className="text-on-surface-variant hover:text-on-surface transition disabled:opacity-50"
                      aria-label="Fermer la section mot de passe"
                    >
                      <span className="material-symbols-outlined">close</span>
                    </button>
                  </div>

                  {pwdError && (
                    <div className="flex items-center gap-sm bg-error-container border border-error/20 text-on-error-container rounded-lg px-md py-sm" role="alert">
                      <span className="material-symbols-outlined">error</span>
                      <span className="font-label-bold text-label-sm">{pwdError}</span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="profile-pwd-current"
                      className="block font-label-bold text-label-bold text-on-surface-variant mb-xs"
                    >
                      Mot de passe actuel
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
                        key
                      </span>
                      <input
                        id="profile-pwd-current"
                        type="password"
                        autoComplete="current-password"
                        value={pwd.current}
                        onChange={(e) => setPwd((p) => ({ ...p, current: e.target.value }))}
                        disabled={pending}
                        className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-pwd-next"
                      className="block font-label-bold text-label-bold text-on-surface-variant mb-xs"
                    >
                      Nouveau mot de passe
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
                        password
                      </span>
                      <input
                        id="profile-pwd-next"
                        type="password"
                        autoComplete="new-password"
                        minLength={6}
                        value={pwd.next}
                        onChange={(e) => setPwd((p) => ({ ...p, next: e.target.value }))}
                        disabled={pending}
                        className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
                      />
                    </div>
                    <p className="text-label-sm text-on-surface-variant mt-xs">
                      Minimum 6 caractères.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="profile-pwd-confirm"
                      className="block font-label-bold text-label-bold text-on-surface-variant mb-xs"
                    >
                      Confirmer le nouveau mot de passe
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant material-symbols-outlined" style={{ fontSize: 20 }}>
                        password
                      </span>
                      <input
                        id="profile-pwd-confirm"
                        type="password"
                        autoComplete="new-password"
                        value={pwd.confirm}
                        onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))}
                        disabled={pending}
                        className="w-full bg-surface-container-low border border-outline-variant rounded-lg pl-10 pr-md py-3 focus:ring-2 focus:ring-primary-container focus:border-primary outline-none transition-all font-body-md"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {editing && (
            <div className="flex flex-col-reverse sm:flex-row gap-sm pt-md">
              <button
                type="button"
                onClick={cancelEditing}
                disabled={pending}
                className="flex-1 px-lg py-md border border-outline-variant rounded-xl font-label-bold hover:bg-surface-container-low transition-all disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={pending || avatarUploading}
                className="flex-1 inline-flex items-center justify-center gap-sm px-lg py-md bg-primary-container text-white rounded-xl font-label-bold hover:bg-primary transition-all active:scale-95 shadow-md disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined">
                  {pending ? "hourglass_top" : "save"}
                </span>
                {pending ? "Enregistrement…" : "Enregistrer"}
              </button>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
