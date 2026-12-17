import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getMyDraw } from '../api.js';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonCard } from '../components/Skeleton.jsx';
import { useToast } from '../components/Toast.jsx';

const CONFETTI_COLORS = ['#d9a441', '#f3d488', '#1e5c3a', '#93202f', '#fffaf0'];
const CONFETTI_COUNT = 28;

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function Confetti() {
  const pieces = useRef(
    Array.from({ length: CONFETTI_COUNT }, (_, i) => {
      const angle = (i / CONFETTI_COUNT) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 90 + Math.random() * 140;
      return {
        dx: `${Math.cos(angle) * dist}px`,
        dy: `${Math.sin(angle) * dist - 40}px`,
        rot: `${Math.random() * 540 - 270}deg`,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: i % 3 === 0,
      };
    }),
  );
  return (
    <div aria-hidden="true">
      {pieces.current.map((p, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            '--dx': p.dx,
            '--dy': p.dy,
            '--rot': p.rot,
            background: p.color,
            borderRadius: p.round ? '50%' : '2px',
          }}
        />
      ))}
    </div>
  );
}

function GiftBox({ size = 110 }) {
  return (
    <svg
      className="gift-box"
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      aria-hidden="true"
    >
      <rect x="14" y="42" width="68" height="44" rx="7" fill="#f3d488" />
      <rect x="14" y="30" width="68" height="18" rx="5" fill="#1e5c3a" />
      <rect x="44" y="30" width="8" height="56" fill="#d9a441" />
      <path
        d="M48 30c-11-15-26-8-26-8s4 14 16 14h10zm0 0c11-15 26-8 26-8s-4 14-16 14H48z"
        fill="#93202f"
      />
      <circle cx="48" cy="60" r="7" fill="#93202f" />
    </svg>
  );
}

export default function RevealPage() {
  const { eventId } = useParams();
  const toast = useToast();
  const [draw, setDraw] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [flipped, setFlipped] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  useEffect(() => {
    setLoading(true);
    getMyDraw(eventId)
      .then(setDraw)
      .catch((err) => {
        setError(err.message);
        toast.error(err.message);
      })
      .finally(() => setLoading(false));
  }, [eventId, toast]);

  function onFlip() {
    if (!flipped) {
      setFlipped(true);
      if (!prefersReducedMotion()) setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 1100);
    }
  }

  if (loading) {
    return <SkeletonCard />;
  }

  if (error) {
    return (
      <section className="card">
        <EmptyState icon="lock" title="Could not load your reveal">
          {error}
        </EmptyState>
        <Link className="btn btn-ghost" to={`/event/${eventId}`} style={{ marginTop: 16 }}>
          Back to event
        </Link>
      </section>
    );
  }

  if (!draw) {
    return <SkeletonCard />;
  }

  if (!draw.drawn) {
    return (
      <section className="card">
        <h2>Not drawn yet</h2>
        <EmptyState icon="snow" title="The circle is not ready">
          The organizer has not pressed Draw. Check back after the circle is made.
        </EmptyState>
        <Link className="btn btn-ghost" to={`/event/${eventId}`} style={{ marginTop: 16 }}>
          Back to event
        </Link>
      </section>
    );
  }

  if (!draw.receiver) {
    return (
      <section className="card">
        <h2>No match for you</h2>
        <EmptyState icon="users" title="You are not in the draw">
          You do not have a draw row. If you dropped out, that is expected. Nobody else can see other
          people’s matches either.
        </EmptyState>
        <Link className="btn btn-ghost" to={`/event/${eventId}`} style={{ marginTop: 16 }}>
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
            onClick={onFlip}
            aria-label="Tap to reveal your match"
          >
            <GiftBox />
            <h2>Tap to reveal</h2>
            <p>Only you will see this. The organizer cannot peek.</p>
          </button>
          <div className="flip-face flip-back">
            <h2>Your secret Santa for</h2>
            <p className="receiver">{draw.receiver.name}</p>
            <p className="muted" style={{ marginBottom: 0 }}>
              Their wishlist
            </p>
            {draw.wishlist.length === 0 ? (
              <EmptyState icon="gift" title="Nothing on the list yet">
                They have not added any items yet.
              </EmptyState>
            ) : (
              <ul className="chips">
                {draw.wishlist.map((item) => (
                  <li className="chip" key={item.id}>
                    {item.text}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        {showConfetti ? <Confetti /> : null}
      </div>
      <p style={{ textAlign: 'center', marginTop: 18 }}>
        <Link className="btn btn-ghost" to={`/event/${eventId}`}>
          Back to event
        </Link>
      </p>
    </>
  );
}
