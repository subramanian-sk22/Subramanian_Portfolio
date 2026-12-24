import Link from "next/link";
export default function Missing() {
  return (
    <main className="wrap section">
      <span className="label">404</span>
      <h1>Page not found.</h1>
      <Link className="btn primary" href="/">
        Back to the portfolio
      </Link>
    </main>
  );
}
