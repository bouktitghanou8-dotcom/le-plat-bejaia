import Link from "next/link";
import { query } from "@/lib/db";

export default async function HomePage() {
  let featured = [];
  try {
    featured = await query(
      `SELECT r.id, r.name, r.category, r.description, r.image_url, r.delivery_fee,
              COALESCE(AVG(rv.rating), 0) AS avg_rating
         FROM restaurants r
         LEFT JOIN reviews rv ON rv.restaurant_id = r.id
        WHERE r.is_active = 1
        GROUP BY r.id
        ORDER BY avg_rating DESC, r.created_at DESC
        LIMIT 3`
    );
  } catch {
    featured = [];
  }

  return (
    <main className="pt-20">
      <section className="relative min-h-[870px] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuD4isVdLfqRc5Nup-xjDC7az13ve4BnrSKjtZL15GNCFd8-wLB-amEoSa4mKSWIH-sX29WW2O_O6L9d1QBCjFLVBfJ1r9w9szFHcZfS-PS5GRcQKmOi03wj-tvRbSfo5ypudoZ75w75fMthzyZiiZXtcFXd0ZjCcDUOs4EO5LC-nC8SGMTITOMXD8uLE5vL1NAEU8x9UIl-7TWlOUyHi_0C7EAp4W6PZH3v5GrXM_x1v_GD38bx4uELPCnXLOG0Zpt0u7LJrGpP0g"
            alt="Cuisine kabyle moderne dans une lumière chaude"
            className="w-full h-full object-cover opacity-90"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6 w-full py-xl">
          <div className="max-w-2xl">
            <h1 className="font-headline-xl text-headline-xl text-on-background mb-6">
              Savourez le meilleur de{" "}
              <span className="text-primary">Béjaïa</span>, livré chez vous.
            </h1>
            <p className="font-body-lg text-body-lg text-on-surface-variant mb-10 max-w-lg">
              Découvrez les trésors culinaires de la perle de la Kabylie. Des
              plats traditionnels aux saveurs internationales, tout est à
              portée de clic.
            </p>
            <Link
              href="/recherche"
              className="inline-block px-lg py-md bg-primary-container text-white font-label-bold rounded-xl shadow-lg hover:bg-primary transition-all"
            >
              Explorer les restaurants
            </Link>
            <div className="mt-8 flex items-center space-x-4">
              <div className="flex -space-x-3">
                <div className="w-10 h-10 rounded-full border-2 border-white bg-gray-200" />
                <div className="w-10 h-10 rounded-full border-2 border-white bg-gray-300" />
                <div className="w-10 h-10 rounded-full border-2 border-white bg-gray-400" />
              </div>
              <p className="text-label-sm font-label-sm text-on-surface-variant">
                Rejoint par{" "}
                <span className="font-bold text-primary">2,500+</span> gourmands
                à Béjaïa
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-24 max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="font-headline-lg text-headline-lg text-on-background mb-4">
            Comment ça marche
          </h2>
          <div className="w-24 h-1.5 bg-primary-container mx-auto rounded-full"></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          {[
            {
              icon: "restaurant",
              t: "1. Cherchez",
              d: "Trouvez vos restos préférés parmi une sélection rigoureuse de la ville.",
            },
            {
              icon: "shopping_cart_checkout",
              t: "2. Commandez",
              d: "Choisissez vos plats et personnalisez-les selon vos envies du moment.",
            },
            {
              icon: "delivery_dining",
              t: "3. Recevez",
              d: "Livraison rapide à votre porte, avec suivi en temps réel dans tout Béjaïa.",
            },
          ].map((step) => (
            <div key={step.icon} className="group text-center">
              <div className="w-24 h-24 bg-surface-container mx-auto rounded-3xl flex items-center justify-center mb-6 group-hover:bg-primary-fixed transition-colors duration-300">
                <span className="material-symbols-outlined text-4xl text-primary">
                  {step.icon}
                </span>
              </div>
              <h3 className="font-headline-md text-headline-md mb-2">
                {step.t}
              </h3>
              <p className="text-body-md text-on-surface-variant">{step.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="py-24 bg-surface-container-low">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="font-headline-lg text-headline-lg text-on-background">
                Restaurants en vedette
              </h2>
              <p className="text-body-md text-on-surface-variant">
                Les adresses incontournables recommandées par la communauté.
              </p>
            </div>
            <Link
              href="/recherche"
              className="text-primary font-label-bold flex items-center space-x-2 hover:underline"
            >
              <span>Voir tout</span>
              <span className="material-symbols-outlined text-sm">
                arrow_forward_ios
              </span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {featured.length === 0 ? (
              <p className="col-span-full text-center text-on-surface-variant">
                Aucun restaurant disponible.
              </p>
            ) : (
              featured.map((r) => (
                <Link
                  key={r.id}
                  href={`/restaurants/${r.id}`}
                  className="bg-white rounded-xl overflow-hidden soft-shadow hover-shadow transition-all duration-300 group block"
                >
                  <div className="relative h-56 overflow-hidden bg-surface-container-high flex items-center justify-center">
                    {r.image_url ? (
                      <img
                        src={r.image_url}
                        alt={r.name}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                    ) : (
                      <span
                        className="material-symbols-outlined text-primary"
                        style={{ fontSize: 64 }}
                      >
                        storefront
                      </span>
                    )}
                    <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full flex items-center space-x-1 shadow-sm">
                      <span
                        className="material-symbols-outlined text-yellow-500 text-sm"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        star
                      </span>
                      <span className="text-label-bold">
                        {Number(r.avg_rating || 0).toFixed(1)}
                      </span>
                    </div>
                  </div>
                  <div className="p-6">
                    <h3 className="font-headline-md text-headline-md mb-1">
                      {r.name}
                    </h3>
                    <p className="text-label-sm text-on-surface-variant mb-2">
                      {r.category}
                    </p>
                    <p className="text-body-md text-on-surface-variant line-clamp-2 mb-4">
                      {r.description || "Découvrez ce restaurant."}
                    </p>
                    <div className="flex justify-between items-center pt-4 border-t border-gray-50">
                      <span className="text-label-sm text-on-surface-variant flex items-center">
                        <span className="material-symbols-outlined text-sm mr-1">
                          schedule
                        </span>{" "}
                        20-40 min
                      </span>
                      <span className="text-primary-container font-label-bold">
                        Voir le menu →
                      </span>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="bg-primary-container rounded-3xl p-12 overflow-hidden relative">
          <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 items-center gap-12">
            <div className="text-white">
              <h2 className="font-headline-lg text-headline-lg mb-6">
                Mangez mieux, commandez plus vite.
              </h2>
              <p className="font-body-lg text-body-lg mb-8 opacity-90">
                Téléchargez notre application mobile pour profiter d&apos;offres
                exclusives et d&apos;un suivi de commande en temps réel.
              </p>
              <div className="flex flex-wrap gap-4">
                <a
                  href="https://apps.apple.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-on-background text-white px-6 py-3 rounded-xl flex items-center space-x-3 hover:bg-gray-800 transition-colors"
                >
                  <span className="material-symbols-outlined">ios</span>
                  <div className="text-left">
                    <p className="text-[10px] uppercase leading-none">
                      Disponible sur
                    </p>
                    <p className="text-lg font-bold leading-none">App Store</p>
                  </div>
                </a>
                <a
                  href="https://play.google.com/store"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-on-background text-white px-6 py-3 rounded-xl flex items-center space-x-3 hover:bg-gray-800 transition-colors"
                >
                  <span className="material-symbols-outlined">
                    play_store_installed
                  </span>
                  <div className="text-left">
                    <p className="text-[10px] uppercase leading-none">
                      Disponible sur
                    </p>
                    <p className="text-lg font-bold leading-none">
                      Google Play
                    </p>
                  </div>
                </a>
              </div>
            </div>
            <div className="hidden md:block">
              <img
                className="w-full max-w-sm mx-auto drop-shadow-2xl"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuD90ZGvFLFYHkV_XoxZOmfU4ttXXwp71dghhZOnEhgXeh87nN4R4trykkrLn1WlJnXu1yhLUQ_1qMJY35gM_5j3wBz8QZqUrbuNnBtA1768fV55COivz-tk_YxWuoR-vu3baJ2aTJKiSwfiPpp8BaV4pHBVZvQ1fyO9UAlLGXE7LiZGfA36wPnYAk2VP2PtKYdfhsiQgEkLf7mOi5xgbON0nYqhc-IElwVr3F5aIt24Rqgw3AoSjwfwmk075p_rR5bOMlF80drxBg"
                alt="Application mobile Le Plat Béjaïa"
              />
            </div>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2"></div>
        </div>
      </section>
    </main>
  );
}
