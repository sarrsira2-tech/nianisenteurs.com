import Link from "next/link";

export default function NotFound() {
  return (
    <section className="card narrow">
      <h1>404</h1>
      <p>Page introuvable · Page not found</p>
      <Link href="/" className="btn">←</Link>
    </section>
  );
}
