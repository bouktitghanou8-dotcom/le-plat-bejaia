import { redirect } from "next/navigation";
import { findUserById } from "@/lib/queries";
import { getSession } from "@/lib/auth";
import LogoutButton from "./LogoutButton";
import ProfileForm from "./ProfileForm";

export default async function ProfilPage() {
  const session = await getSession();
  if (!session) redirect("/connexion");
  const user = await findUserById(session.id);

  return (
    <main className="pt-24 pb-12 max-w-3xl mx-auto px-6">
      <div className="mb-lg">
        <p className="text-label-sm uppercase tracking-widest text-primary mb-xs font-label-bold">
          Espace personnel
        </p>
        <h1 className="font-headline-xl text-headline-xl mb-sm">Mon profil</h1>
        <p className="text-body-lg text-on-surface-variant">
          Gérez vos informations personnelles et votre photo.
        </p>
      </div>

      <ProfileForm initialUser={user} />

      <section className="mt-lg bg-surface-container-lowest rounded-xl shadow-md border border-surface-variant p-xl">
        <div className="flex items-center gap-sm mb-md">
          <span className="material-symbols-outlined text-error">logout</span>
          <h2 className="font-headline-md text-headline-md">Session</h2>
        </div>
        <p className="text-body-md text-on-surface-variant mb-md">
          Vous serez redirigé vers la page d&apos;accueil.
        </p>
        <LogoutButton />
      </section>
    </main>
  );
}
