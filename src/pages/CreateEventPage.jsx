import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createEvent } from '../api.js';

export default function CreateEventPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [yourName, setYourName] = useState('');
  const [budget, setBudget] = useState('1500');
  const [date, setDate] = useState('2026-12-25');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const event = await createEvent({ name, budget, date, organizerName: yourName });
      navigate(`/event/${event.eventId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card">
      <h2>Create event</h2>
      <p className="muted">You will be the organizer. Friends can join with a link.</p>
      {error ? <p className="banner banner-error">{error}</p> : null}
      <form className="stack" onSubmit={onSubmit}>
        <label>
          Event name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Office friends 2026"
          />
        </label>
        <label>
          Your name (members will see this)
          <input
            value={yourName}
            onChange={(e) => setYourName(e.target.value)}
            placeholder="What should friends call you?"
          />
        </label>
        <label>
          Budget (₹)
          <input
            type="number"
            min="1"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </label>
        <label>
          Gift exchange date
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <button className="btn btn-primary" type="submit" disabled={saving}>
          {saving ? 'Creating…' : 'Create event'}
        </button>
      </form>
    </section>
  );
}
