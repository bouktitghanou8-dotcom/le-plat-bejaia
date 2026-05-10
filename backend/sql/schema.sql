-- REBUILD DATABASE (safe to re-run)
DROP DATABASE IF EXISTS multi_restaurant;
CREATE DATABASE multi_restaurant CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE multi_restaurant;

-- Drop tables (order matters because of FK)
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS menu_items;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS restaurants;

CREATE TABLE IF NOT EXISTS restaurants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(80) DEFAULT 'Divers',
  description TEXT NULL,
  delivery_fee DECIMAL(10,2) DEFAULT 0,
  image_url TEXT NULL,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_restaurants_name (name)
);

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(40) NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'restaurateur', 'client') NOT NULL DEFAULT 'client',
  restaurant_id INT NULL,
  avatar_url TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS menu_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  name VARCHAR(140) NOT NULL,
  description TEXT NULL,
  price DECIMAL(10,2) NOT NULL,
  category VARCHAR(80) DEFAULT 'Plat',
  image_url TEXT NULL,
  is_available TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_menu_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id INT NOT NULL,
  restaurant_id INT NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  status ENUM('pending', 'confirmed', 'preparing', 'on_the_way', 'delivered', 'cancelled') DEFAULT 'pending',
  delivery_address VARCHAR(255) NULL,
  payment_method ENUM('cash', 'card') DEFAULT 'cash',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_client FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_orders_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_item_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_order_items_menu FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_id INT NOT NULL,
  restaurant_id INT NOT NULL,
  rating INT NOT NULL,
  comment TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_client FOREIGN KEY (client_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_reviews_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

-- Restaurants réels de Béjaïa (idempotent : UNIQUE KEY sur le nom)
INSERT INTO restaurants (name, category, description, delivery_fee, image_url) VALUES
('Khider', 'Pizza', 'Institution béjaouie : pizzas à la pâte légère, tacos et sandwichs gourmands.', 100, NULL),
('West Mister', 'Burger', 'Burgers généreux, wings croustillants et sauces maison sur le port de Béjaïa.', 150, NULL),
('Opera', 'Cuisine traditionnelle', 'Cuisine algérienne raffinée au cœur de Béjaïa : couscous, tajines et grillades.', 0, NULL),
('Pizza Hyatt', 'Pizza', 'Pizzeria familiale incontournable de Béjaïa, four à pierre et produits frais.', 100, NULL),
('Restaurant Yemma', 'Kabyle', 'Cuisine kabyle authentique : recettes transmises de mère en fille, produits du terroir.', 80, NULL),
('Le Dauphin', 'Poisson', 'Poissons et fruits de mer pêchés du jour, ambiance bord de mer à Béjaïa.', 200, NULL);

-- Mot de passe: admin123
INSERT INTO users (name, email, phone, password_hash, role)
VALUES ('Super Admin', 'admin@leplat.dz', '0550000000', '$2b$10$j/SUFwLqbBwSwKn8GBQ/FePfpMNZK3lxx/QCXBBNFP6iHrmuVuOI2', 'admin')
;

-- Mot de passe: client123
INSERT INTO users (name, email, phone, password_hash, role)
VALUES ('Client Test', 'client@test.com', '0551112233', '$2b$10$R3jmbSdgutGE9riKpGeyw.a3GY6T6TQOWzvYUn/W3V3yrz6U1MnY6', 'client')
;

-- Pour ajouter les menus complets (48 plats), exécuter à la racine du projet :
--   node seed-bejaia.js
-- Le script est idempotent : il vérifie l'existence avant chaque INSERT.
