import Link from "next/link";

export default function Home() {
  return (
    <div className="page">
      <section className="hero">
        <div className="hero__content">
          <span className="hero__tag">Private • Real-Time • Ephemeral</span>
          <h1 className="hero__title">
            Whisper in <span>pulse-lit rooms</span> where every message fades on a
            heartbeat.
          </h1>
          <p className="hero__copy">
            PulseChat gives you secure, private rooms with live messaging and
            server-enforced self-destruct timers. Share the room code or link,
            join instantly, and let the moment disappear on your schedule.
          </p>
          <div className="hero__actions">
            <Link className="button button--primary" href="/create">
              Create a Room
            </Link>
            <Link className="button button--secondary" href="/join">
              Join a Room
            </Link>
          </div>
        </div>
        <div className="card card--glow">
          <div className="section">
            <h2 className="section__title">Why PulseChat</h2>
            <p className="helper">
              Built for moments that deserve privacy, speed, and polish.
            </p>
            <div className="section">
              <div>
                <h3>Self-destructing messages</h3>
                <p className="helper">
                  25s, 40s, or 60s timers with backend enforcement and synced
                  deletion across every device.
                </p>
              </div>
              <div>
                <h3>Persistent rooms</h3>
                <p className="helper">
                  Rooms live forever until you stop using them. Rejoin anytime
                  with the same code.
                </p>
              </div>
              <div>
                <h3>Real-time glow</h3>
                <p className="helper">
                  Socket-powered updates deliver instant arrivals, departures,
                  and countdown visuals.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">How it works</h2>
        <div className="card">
          <div className="section">
            <p className="helper">1. Create a room and share the link.</p>
            <p className="helper">2. Pick a timer and send your message.</p>
            <p className="helper">3. The backend deletes messages on expiry.</p>
          </div>
        </div>
      </section>

      <footer className="footer">
        PulseChat is optimized for mobile-first experiences and built to deploy
        instantly.
      </footer>
    </div>
  );
}
