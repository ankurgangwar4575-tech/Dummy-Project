import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { joinEvent } from '../api.js';

export default function JoinEventPage() {
  const { eventId: eventIdFromUrl } = useParams();
  const navigate = useNavigate();
  const [eventId, setEventId] = useState(eventIdFromUrl || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const event = await joinEvent(eventId.trim());
      navigate(`/event/${event.eventId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2>Join event</h2>
      <p className="muted">Paste the invite code from your friend. Demo code: evt-friends-2026</p>
      {error ? <p className="banner banner-error">{error}</p> : null}
      <form className="stack" onSubmit={onSubmit}>
        <label>
          Invite code
          <input
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            placeholder="evt-friends-2026"
          />
        </label>
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'Joining…' : 'Join event'}
        </button>
      </form>
    </section>
  );
}
