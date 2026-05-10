import Link from "next/link";

export default function BrandLink({ href = "/", className = "" }) {
  return (
    <Link
      className={`text-2xl font-black italic text-orange-600 tracking-tighter ${className}`}
      href={href}
    >
      Le Plat Béjaïa
    </Link>
  );
}
