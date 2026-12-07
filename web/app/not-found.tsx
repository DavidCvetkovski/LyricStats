import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-20 sm:py-28 text-center">
      <p className="smallcaps text-accent mb-4">Error 404 · Not in the archive</p>
      <h1 className="display text-ink" style={{ fontSize: "clamp(2.5rem, 9vw, 5rem)" }}>
        This page was never filed.
      </h1>
      <p className="mt-6 font-serif italic text-xl text-ink-soft">
        The link may be old, or the address mistyped. Everything we have read is a search away.
      </p>
      <div className="mt-10 flex flex-wrap justify-center gap-4">
        <Link href="/" className="pill">Find an artist →</Link>
        <Link href="/song" className="pill pill-ghost">Read a song</Link>
        <Link href="/issues" className="pill pill-ghost">The journal</Link>
      </div>
    </div>
  );
}
