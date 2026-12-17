import { Link } from 'react-router-dom';

function StepIcon({ children }) {
  return <span className="step-icon">{children}</span>;
}

const STEPS = [
  {
    title: 'Create or join',
    text: 'Start an event and share the invite link, or paste a friend’s link to join theirs.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    title: 'Add wishlists & rules',
    text: 'Everyone adds gift ideas privately. The organizer can mark pairs who must not draw each other.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M20 6 9 17l-5-5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    title: 'Draw & reveal',
    text: 'One fair circle, then each person privately reveals only their own Santa.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="10" width="16" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
        <path d="M12 10v10M4 14h16" stroke="currentColor" strokeWidth="2" />
        <path d="M12 10c-2-3-5-1.5-5-1.5S8.5 10 11 10h1zm0 0c2-3 5-1.5 5-1.5S15.5 10 13 10h-1z" fill="currentColor" />
      </svg>
    ),
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <h2>Christmas, even when you are in different cities.</h2>
        <p className="tagline">Draw names. Keep secrets. Spread joy.</p>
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
        <h3>How it works</h3>
        <ol className="steps">
          {STEPS.map((step, i) => (
            <li className="step" key={step.title}>
              <StepIcon>{step.icon}</StepIcon>
              <div>
                <h3>
                  {i + 1}. {step.title}
                </h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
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
