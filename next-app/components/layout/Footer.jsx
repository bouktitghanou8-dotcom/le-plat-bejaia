import Image from "next/image";

export default function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-200 pt-24 pb-12 mt-24">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16">
          <div className="col-span-1 md:col-span-1">
            <h2 className="font-black text-2xl text-gray-900 mb-6">
              Le Plat Béjaïa
            </h2>
            <p className="font-plus-jakarta text-xs text-gray-500 mb-6 leading-relaxed">
              © 2024 Le Plat Béjaïa. La saveur locale livrée chez vous. La
              première plateforme dédiée à la gastronomie de Béjaïa.
            </p>
            <div className="flex space-x-4">
              <a
                className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-primary transition-colors"
                href="#"
              >
                <span className="material-symbols-outlined text-lg">
                  social_leaderboard
                </span>
              </a>
              <a
                className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-primary transition-colors"
                href="#"
              >
                <span className="material-symbols-outlined text-lg">
                  photo_camera
                </span>
              </a>
            </div>
          </div>
          <div>
            <h4 className="font-headline-md text-sm uppercase tracking-wider mb-6">
              Plateforme
            </h4>
            <ul className="space-y-4">
              <li>
                <a
                  className="font-plus-jakarta text-xs text-gray-500 hover:text-orange-500 underline decoration-orange-500/30 underline-offset-4 transition-all"
                  href="#"
                >
                  À propos
                </a>
              </li>
              <li>
                <a
                  className="font-plus-jakarta text-xs text-gray-500 hover:text-orange-500 underline decoration-orange-500/30 underline-offset-4 transition-all"
                  href="#"
                >
                  Devenir Partenaire
                </a>
              </li>
              <li>
                <a
                  className="font-plus-jakarta text-xs text-gray-500 hover:text-orange-500 underline decoration-orange-500/30 underline-offset-4 transition-all"
                  href="#"
                >
                  Centre d&apos;aide
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-headline-md text-sm uppercase tracking-wider mb-6">
              Légal
            </h4>
            <ul className="space-y-4">
              <li>
                <a
                  className="font-plus-jakarta text-xs text-gray-500 hover:text-orange-500 underline decoration-orange-500/30 underline-offset-4 transition-all"
                  href="#"
                >
                  Confidentialité
                </a>
              </li>
              <li>
                <a
                  className="font-plus-jakarta text-xs text-gray-500 hover:text-orange-500 underline decoration-orange-500/30 underline-offset-4 transition-all"
                  href="#"
                >
                  Conditions Générales
                </a>
              </li>
              <li>
                <a
                  className="font-plus-jakarta text-xs text-gray-500 hover:text-orange-500 underline decoration-orange-500/30 underline-offset-4 transition-all"
                  href="#"
                >
                  Cookies
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-headline-md text-sm uppercase tracking-wider mb-6">
              Quartiers desservis
            </h4>
            <ul className="space-y-2">
              <li className="text-xs text-gray-500">Ihaddaden</li>
              <li className="text-xs text-gray-500">Iri n&apos;Djama</li>
              <li className="text-xs text-gray-500">Targa Ouzemour</li>
              <li className="text-xs text-gray-500">Sidi Ahmed</li>
            </ul>
          </div>
        </div>
        <div className="pt-8 border-t border-gray-200 flex flex-col md:flex-row justify-between items-center">
          <p className="text-[10px] text-gray-400 font-plus-jakarta mb-4 md:mb-0">
            Fabriqué avec passion pour la gastronomie de Bougie.
          </p>
          <div className="flex space-x-6">
            <Image
              className="h-6 grayscale opacity-50"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBuOM24GiV6MMaaKSWSWXV4ZYL3wZs-14IF2suOjkWP3rewlG6in0EQmzPbgwamGX_LxhMioad5fy5xGE3L6qxb1qM9kzNcwv5Wck4F5K6hIKh6bEXWgKMnvcrNsu9MXEMsm5xGhD3A9WFmNI3jbBaJIM9tl2RmybS5D5ZXhPSVdrIhCLGp5a_FYeQHV7v3kxy6I0Pa6quuoVktO16PE1NYpAOMYAeBl2Jbr010nJzdEkPz5aXc3thR-WxSNoTfpVep_4ZvQSYpiw"
              alt="Moyens de paiement"
              width={120}
              height={24}
              unoptimized
            />
          </div>
        </div>
      </div>
    </footer>
  );
}
