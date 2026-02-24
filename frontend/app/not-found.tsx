import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page">
      <section className="card card--glow">
        <h1 className="section__title">That room drifted away</h1>
        <p className="helper">
          The page you are looking for does not exist. Start with a new room or
          join an existing one.
        </p>
        <div className="hero__actions">
          <Link className="button button--primary" href="/create">
            Create room
          </Link>
          <Link className="button button--secondary" href="/join">
            Join room
          </Link>
        </div>
      </section>
    </div>
  );
}
