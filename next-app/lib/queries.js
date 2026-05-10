import { queryOne, query } from "@/lib/db";

export function findUserByEmail(email) {
  return queryOne("SELECT * FROM users WHERE email = ?", [email]);
}

export function findUserById(id) {
  return queryOne(
    "SELECT id, name, email, phone, role, restaurant_id, avatar_url, created_at FROM users WHERE id = ?",
    [id]
  );
}

export function findRestaurantById(id) {
  return queryOne("SELECT * FROM restaurants WHERE id = ?", [id]);
}

export function listMenuItemsByRestaurant(restaurantId) {
  return query(
    "SELECT id, restaurant_id, name, description, price, category, image_url, is_available FROM menu_items WHERE restaurant_id = ? ORDER BY id DESC",
    [restaurantId]
  );
}
