import { Link } from 'react-router-dom';

export default function HomePage() {
  return (
    <>
      <section className="card">
        <h2>Christmas, even when you are in different cities.</h2>
        <p className="muted">
          Create an event, share a link, draw a fair circle, and reveal only your own Santa.
        </p>
        <div className="row">
          <Link className="btn btn-primary half" to="/create">
            Create event
          </Link>
          <Link className="btn btn-secondary half" to="/join">
            Join event
          </Link>
        </div>
      </section>
      <section className="card">
        <h3>Try the demo event</h3>
        <p className="muted">
          A friends group is already set up with wishlists and one not-allowed pair (Priya and Rohan).
        </p>
        <Link className="btn btn-ghost" to="/event/evt-friends-2026">
          Open Friends Across Cities 2026
        </Link>
      </section>
    </>
  );
}
