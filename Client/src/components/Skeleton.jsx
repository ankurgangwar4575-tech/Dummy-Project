export function SkeletonLines({ lines = 3 }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <div
          key={i}
          className={`skeleton sk-line ${i === lines - 1 ? 'short' : ''}`}
        />
      ))}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <section className="card sk-card" aria-hidden="true">
      <div className="skeleton sk-line" style={{ width: '45%', height: 22 }} />
      <SkeletonLines lines={3} />
    </section>
  );
}

export function SkeletonRows({ rows = 4 }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div className="sk-row" key={i}>
          <div className="skeleton sk-avatar" />
          <div className="skeleton sk-line sk-text" />
        </div>
      ))}
    </div>
  );
}
