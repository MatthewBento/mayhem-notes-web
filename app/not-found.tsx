import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap" style={{ padding: "80px 0" }}>
      <h1>Page not found</h1>
      <p className="sub">That page isn&apos;t here. Head back to the Mayhem Notes homepage.</p>
      <Link className="btn btn-lg btn-primary" href="/">
        Back to Mayhem Notes
      </Link>
    </main>
  );
}
