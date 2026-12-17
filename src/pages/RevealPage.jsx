import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getMyDraw } from '../api.js';

export default function RevealPage() {
  const { eventId } = useParams();
  const [draw, setDraw] = useState(null);
  const [error, setError] = useState('');
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    getMyDraw(eventId)
      .then(setDraw)
      .catch((err) => setError(err.message));
  }, [eventId]);

  if (error) {
    return (
      <section className="card">
        <p className="banner banner-error">{error}</p>
        <Link className="btn btn-ghost" to={`/event/${eventId}`}>
          Back to event
        </Link>
      </section>
    );
  }

  if (!draw) {
    return (
      <section className="card">
        <p className="muted">Loading your secret…</p>
      </section>
    );
  }

  if (!draw.drawn) {
    return (
      <section className="card">
        <h2>Not drawn yet</h2>
        <p className="empty">The organizer has not pressed Draw. Check back after the circle is made.</p>
        <Link className="btn btn-ghost" to={`/event/${eventId}`}>
          Back to event
        </Link>
      </section>
    );
  }

  if (!draw.receiver) {
    return (
      <section className="card">
        <h2>No match for you</h2>
        <p className="empty">
          You do not have a draw row. If you dropped out, that is expected. Nobody else can see other
          people’s matches either.
        </p>
        <Link className="btn btn-ghost" to={`/event/${eventId}`}>
          Back to event
        </Link>
      </section>
    );
  }

  return (
    <>
      <div className="flip-wrap">
        <div className={`flip-card ${flipped ? 'is-flipped' : ''}`}>
          <button
            type="button"
            className="flip-face flip-front"
            onClick={() => setFlipped(true)}
          >
            <h2>Tap to reveal</h2>
            <p>Only you will see this. The organizer cannot peek.</p>
          </button>
          <div className="flip-face flip-back">
            <h2>You are Santa for {draw.receiver.name}</h2>
            <p className="muted">Their wishlist</p>
            {draw.wishlist.length === 0 ? (
              <p className="empty">They have not added any items yet.</p>
            ) : (
              <ul>
                {draw.wishlist.map((item) => (
                  <li key={item.id}>{item.text}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
      <p style={{ textAlign: 'center', marginTop: 16 }}>
        <Link className="btn btn-ghost" to={`/event/${eventId}`}>
          Back to event
        </Link>
      </p>
    </>
  );
}
