// Seed idempotent : ajoute les restaurants et menus de Béjaïa s'ils n'existent pas.
// Exécution : node seed-bejaia.js
require("dotenv").config();
const mysql = require("mysql2/promise");

const RESTAURANTS = [
  {
    name: "Khider",
    category: "Pizza",
    description:
      "Institution béjaouie : pizzas à la pâte légère, tacos et sandwichs gourmands.",
    delivery_fee: 100,
    items: [
      { name: "Pizza Margherita", category: "Pizza", price: 700, description: "Sauce tomate, mozzarella, basilic." },
      { name: "Pizza 4 Fromages", category: "Pizza", price: 950, description: "Mozzarella, gruyère, gorgonzola, parmesan." },
      { name: "Pizza Khider Spéciale", category: "Pizza", price: 1200, description: "Viande hachée, poivron, oignon, olives, mozzarella." },
      { name: "Pizza Pepperoni", category: "Pizza", price: 1000, description: "Sauce tomate, mozzarella, pepperoni épicé." },
      { name: "Tacos Poulet", category: "Sandwich", price: 600, description: "Poulet grillé, frites, sauce algérienne, gruyère fondu." },
      { name: "Cheeseburger Maison", category: "Sandwich", price: 550, description: "Pain brioché, steak haché, cheddar, oignons confits." },
      { name: "Frites Maison", category: "Entrées", price: 250, description: "Pommes de terre fraîches, sel marin." },
      { name: "Coca-Cola 33cl", category: "Boissons", price: 100, description: null },
      { name: "Selecto Pomme 33cl", category: "Boissons", price: 100, description: null },
    ],
  },
  {
    name: "West Mister",
    category: "Burger",
    description:
      "Burgers généreux, wings croustillants et sauces maison sur le port de Béjaïa.",
    delivery_fee: 150,
    items: [
      { name: "West Burger Classic", category: "Sandwich", price: 700, description: "Steak 150g, salade, tomate, oignon, sauce signature." },
      { name: "West Burger Double", category: "Sandwich", price: 1000, description: "Double steak, double cheddar, bacon de bœuf." },
      { name: "Chicken Burger", category: "Sandwich", price: 750, description: "Filet de poulet pané, coleslaw, sauce barbecue." },
      { name: "Sandwich Grec", category: "Sandwich", price: 650, description: "Pain pita, agneau mariné, tzatziki, légumes croquants." },
      { name: "Wings BBQ x6", category: "Plats principaux", price: 800, description: "Ailes de poulet glacées sauce barbecue, dip ranch." },
      { name: "Onion Rings", category: "Entrées", price: 350, description: "Beignets d'oignon dorés, sauce cocktail." },
      { name: "Hamoud Boualem 33cl", category: "Boissons", price: 100, description: "Soda algérien classique." },
      { name: "Eau minérale Ifri 50cl", category: "Boissons", price: 60, description: null },
    ],
  },
  {
    name: "Opera",
    category: "Cuisine traditionnelle",
    description:
      "Cuisine algérienne raffinée au cœur de Béjaïa : couscous, tajines et grillades.",
    delivery_fee: 0,
    items: [
      { name: "Couscous Royal", category: "Plats principaux", price: 1500, description: "Semoule fine, agneau, poulet, merguez, légumes du marché." },
      { name: "Tajine Agneau Pruneaux", category: "Plats principaux", price: 1700, description: "Mijoté lent, amandes grillées, miel de Kabylie." },
      { name: "Mechoui d'Agneau (200g)", category: "Plats principaux", price: 1900, description: "Cuit au four traditionnel, accompagné de pain maison." },
      { name: "Brick à l'œuf", category: "Entrées", price: 350, description: "Feuilleté croustillant, œuf coulant, persil, citron." },
      { name: "Salade Mechouia", category: "Entrées", price: 500, description: "Poivrons et tomates grillés, ail, huile d'olive." },
      { name: "Makroud aux Dattes", category: "Desserts", price: 400, description: "Pâtisserie semoule-dattes, sirop d'orange." },
      { name: "Thé à la Menthe", category: "Boissons", price: 200, description: "Théière fumante, pignons de pin." },
      { name: "Café Turc", category: "Boissons", price: 150, description: null },
    ],
  },
  {
    name: "Pizza Hyatt",
    category: "Pizza",
    description:
      "Pizzeria familiale incontournable de Béjaïa, four à pierre et produits frais.",
    delivery_fee: 100,
    items: [
      { name: "Pizza Reine", category: "Pizza", price: 850, description: "Champignons, jambon de dinde, mozzarella." },
      { name: "Pizza Capricciosa", category: "Pizza", price: 950, description: "Champignons, artichauts, olives noires, jambon." },
      { name: "Pizza Quatre Saisons", category: "Pizza", price: 1000, description: "4 quartiers : champignons, jambon, artichauts, olives." },
      { name: "Pizza Calzone", category: "Pizza", price: 900, description: "Pizza repliée farcie viande hachée, mozzarella." },
      { name: "Pizza Thon", category: "Pizza", price: 950, description: "Thon, oignons, olives, câpres." },
      { name: "Pâtes Carbonara", category: "Plats principaux", price: 700, description: "Crème, lardons de dinde, parmesan." },
      { name: "Tiramisu Maison", category: "Desserts", price: 400, description: "Mascarpone, café, cacao." },
      { name: "Limonade Citron Vert", category: "Boissons", price: 250, description: "Préparée à la commande." },
    ],
  },
  {
    name: "Restaurant Yemma",
    category: "Kabyle",
    description:
      "Cuisine kabyle authentique : recettes transmises de mère en fille, produits du terroir.",
    delivery_fee: 80,
    items: [
      { name: "Couscous Kabyle (Seksu)", category: "Plats principaux", price: 1300, description: "Semoule, agneau, fèves, courgettes, navets." },
      { name: "Berkoukes", category: "Plats principaux", price: 800, description: "Pâtes roulées maison, pois chiches, légumes." },
      { name: "Tikourbabine", category: "Plats principaux", price: 900, description: "Boulettes de semoule mijotées en sauce rouge." },
      { name: "Tchektchouka", category: "Entrées", price: 500, description: "Poivrons, tomates, œuf, paprika fumé." },
      { name: "Aghroum n'Tajine", category: "Entrées", price: 200, description: "Galette de semoule cuite à la pierre." },
      { name: "Lben Frais", category: "Boissons", price: 150, description: "Petit-lait fermier traditionnel." },
      { name: "Tisane à l'Armoise", category: "Boissons", price: 200, description: "Plante des montagnes de Kabylie." },
    ],
  },
  {
    name: "Le Dauphin",
    category: "Poisson",
    description:
      "Poissons et fruits de mer pêchés du jour, ambiance bord de mer à Béjaïa.",
    delivery_fee: 200,
    items: [
      { name: "Sardines Grillées", category: "Plats principaux", price: 800, description: "À la chermoula, citron confit." },
      { name: "Crevettes Royales (300g)", category: "Plats principaux", price: 1800, description: "Sautées à l'ail et persil." },
      { name: "Calamars Frits", category: "Plats principaux", price: 1200, description: "Anneaux dorés, sauce tartare." },
      { name: "Loup de Mer Grillé", category: "Plats principaux", price: 2200, description: "Au four, herbes fraîches, citron." },
      { name: "Salade Niçoise", category: "Entrées", price: 700, description: "Thon, olives, œuf, anchois, haricots verts." },
      { name: "Soupe de Poisson", category: "Entrées", price: 600, description: "Rascasse, croûtons, rouille, gruyère." },
      { name: "Citronnade Maison", category: "Boissons", price: 250, description: null },
      { name: "Vichy Algérienne 50cl", category: "Boissons", price: 80, description: null },
    ],
  },
];

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "multi_restaurant",
    multipleStatements: false,
  });

  let restoCreated = 0;
  let restoExisting = 0;
  let itemsCreated = 0;
  let itemsSkipped = 0;

  for (const r of RESTAURANTS) {
    const [existing] = await conn.query(
      "SELECT id FROM restaurants WHERE name = ? LIMIT 1",
      [r.name]
    );
    let restaurantId;
    if (existing.length > 0) {
      restaurantId = existing[0].id;
      restoExisting++;
      console.log(`= ${r.name} : déjà présent (id ${restaurantId})`);
    } else {
      const [ins] = await conn.query(
        "INSERT INTO restaurants (name, category, description, delivery_fee, image_url, is_active) VALUES (?, ?, ?, ?, NULL, 1)",
        [r.name, r.category, r.description, r.delivery_fee]
      );
      restaurantId = ins.insertId;
      restoCreated++;
      console.log(`+ ${r.name} : créé (id ${restaurantId})`);
    }

    for (const it of r.items) {
      const [dup] = await conn.query(
        "SELECT id FROM menu_items WHERE restaurant_id = ? AND name = ? LIMIT 1",
        [restaurantId, it.name]
      );
      if (dup.length > 0) {
        itemsSkipped++;
        continue;
      }
      await conn.query(
        "INSERT INTO menu_items (restaurant_id, name, description, price, category, image_url, is_available) VALUES (?, ?, ?, ?, ?, NULL, 1)",
        [restaurantId, it.name, it.description, it.price, it.category]
      );
      itemsCreated++;
    }
  }

  console.log("");
  console.log("=== Résumé ===");
  console.log(`Restaurants créés : ${restoCreated}`);
  console.log(`Restaurants déjà présents : ${restoExisting}`);
  console.log(`Plats créés : ${itemsCreated}`);
  console.log(`Plats déjà présents (ignorés) : ${itemsSkipped}`);

  await conn.end();
})().catch((err) => {
  console.error("ERREUR :", err.message);
  process.exit(1);
});
