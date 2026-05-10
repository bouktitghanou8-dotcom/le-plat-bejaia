import Link from "next/link";
import BrandLink from "@/components/ui/BrandLink";
import { getSession } from "@/lib/auth";
import LogoutButton from "@/app/_components/LogoutButton";

function staffHome(role) {
  if (role === "admin") return "/admin";
  if (role === "restaurateur") return "/restaurateur";
  return "/";
}

export default async function Header() {
  const session = await getSession();
  const isStaff =
    session?.role === "admin" || session?.role === "restaurateur";

  if (isStaff) {
    const home = staffHome(session.role);
    return (
      <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="flex justify-between items-center px-6 py-4 max-w-7xl mx-auto">
          <BrandLink href={home} />
          <div className="flex items-center space-x-2">
            <Link href={home} aria-label="Profil">
              <span className="material-symbols-outlined text-gray-600 cursor-pointer p-2 hover:bg-gray-50 rounded-lg transition-all">
                person
              </span>
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="fixed top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="flex justify-between items-center px-6 py-4 max-w-7xl mx-auto">
        <BrandLink />
        <nav className="hidden md:flex items-center space-x-8 font-plus-jakarta text-sm font-semibold">
          <Link
            className="text-orange-600 border-b-2 border-orange-600 pb-1"
            href="/recherche"
          >
            Explorer
          </Link>
          <Link
            className="text-gray-600 hover:text-orange-500 transition-colors"
            href="/historique"
          >
            Commandes
          </Link>
        </nav>
        <div className="flex items-center space-x-4">
          {session ? (
            <LogoutButton />
          ) : (
            <>
              <Link
                href="/connexion"
                className="px-4 py-2 text-label-bold font-plus-jakarta text-orange-600 hover:bg-orange-50 rounded-lg transition-all"
              >
                Connexion
              </Link>
              <Link
                href="/inscription"
                className="px-6 py-2 bg-primary-container text-white text-label-bold font-plus-jakarta rounded-lg active:scale-95 duration-200 shadow-md"
              >
                Inscription
              </Link>
            </>
          )}
          <div className="flex items-center space-x-2 ml-2">
            <Link href="/panier" aria-label="Panier">
              <span className="material-symbols-outlined text-gray-600 cursor-pointer p-2 hover:bg-gray-50 rounded-lg transition-all">
                shopping_cart
              </span>
            </Link>
            <Link href="/profil" aria-label="Profil">
              <span className="material-symbols-outlined text-gray-600 cursor-pointer p-2 hover:bg-gray-50 rounded-lg transition-all">
                person
              </span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
