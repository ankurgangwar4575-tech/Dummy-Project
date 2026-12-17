const FLAKES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${(i * 23) % 100}%`,
  delay: `${(i % 7) * 1.1}s`,
  duration: `${11 + (i % 5) * 2}s`,
  size: `${11 + (i % 4) * 3}px`,
}));

export default function Snowflakes() {
  return (
    <div className="snow" aria-hidden="true">
      {FLAKES.map((flake) => (
        <span
          key={flake.id}
          className="flake"
          style={{
            left: flake.left,
            animationDelay: flake.delay,
            animationDuration: flake.duration,
            fontSize: flake.size,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
}
