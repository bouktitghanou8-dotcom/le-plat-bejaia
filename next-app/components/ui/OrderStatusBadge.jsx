const CLASSES = {
  pending: "bg-orange-100 text-orange-700",
  confirmed: "bg-blue-100 text-blue-700",
  preparing: "bg-yellow-100 text-yellow-700",
  on_the_way: "bg-purple-100 text-purple-700",
  delivered: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const LABELS = {
  pending: "En attente",
  confirmed: "Confirmée",
  preparing: "En préparation",
  on_the_way: "En livraison",
  delivered: "Livrée",
  cancelled: "Annulée",
};

export function OrderStatusBadge({ status }) {
  return (
    <span
      className={`px-2 py-1 rounded-full text-xs font-medium ${CLASSES[status] || ""}`}
    >
      {LABELS[status] || status}
    </span>
  );
}
