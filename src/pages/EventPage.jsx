import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  addExclusion,
  drawEvent,
  dropoutMember,
  getCurrentUser,
  getEvent,
  listMembers,
} from '../api.js';

export default function EventPage() {
  const { eventId } = useParams();
  const [user, setUser] = useState(null);
  const [event, setEvent] = useState(null);
  const [members, setMembers] = useState([]);
  const [personA, setPersonA] = useState('');
  const [personB, setPersonB] = useState('');
  const [dropoutId, setDropoutId] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function load() {
    const [current, ev, list] = await Promise.all([
      getCurrentUser(),
      getEvent(eventId),
      listMembers(eventId),
    ]);
    setUser(current);
    setEvent(ev);
    setMembers(list);
  }

  useEffect(() => {
    setError('');
    setMessage('');
    load().catch((err) => setError(err.message));
  }, [eventId]);

  const isOrganizer = user && event && user.userId === event.organizerId;
  const activeMembers = members.filter((m) => m.active);
  const nameById = useMemo(
    () => Object.fromEntries(members.map((m) => [m.userId, m.name])),
    [members],
  );

  async function onAddPair(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await addExclusion(eventId, personA, personB);
      setPersonA('');
      setPersonB('');
      await load();
      setMessage('Not-allowed pair saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function onDraw() {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await drawEvent(eventId);
      await load();
      setMessage('Draw complete. Each person can now open Reveal to see only their match.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function confirmDropout() {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const result = await dropoutMember(eventId, dropoutId);
      setShowConfirm(false);
      setDropoutId('');
      await load();
      setMessage(result.message);
    } catch (err) {
      setError(err.message);
      setShowConfirm(false);
    } finally {
      setBusy(false);
    }
  }

  if (!event && !error) {
    return (
      <section className="card">
        <p className="muted">Loading event…</p>
      </section>
    );
  }

  if (!event) {
    return (
      <section className="card">
        <p className="banner banner-error">{error}</p>
      </section>
    );
  }

  return (
    <>
      <section className="card">
        <h2>{event.name}</h2>
        <p className="muted">
          Budget ₹{event.budget} · {event.date} · Status: {event.status}
        </p>
        <p className="muted">Invite code: {event.inviteCode}</p>
        <p className="muted" style={{ wordBreak: 'break-all' }}>
          Invite link:{' '}
          {`${window.location.origin}/join/${eventId}?code=${event.inviteCode}`}
        </p>
        <div className="row">
          <Link className="btn btn-primary half" to={`/event/${eventId}/wishlist`}>
            My wishlist
          </Link>
          <Link className="btn btn-secondary half" to={`/event/${eventId}/reveal`}>
            Reveal
          </Link>
        </div>
      </section>

      {error ? <p className="banner banner-error">{error}</p> : null}
      {message ? <p className="banner banner-ok">{message}</p> : null}

      <section className="card">
        <h3>Members</h3>
        {activeMembers.length === 0 ? (
          <p className="empty">Nobody has joined yet. Share the invite code.</p>
        ) : (
          <ul className="member-list">
            {members.map((m) => (
              <li key={m.userId}>
                <span>
                  {m.name}
                  {m.userId === event.organizerId ? ' (organizer)' : ''}
                </span>
                <span className={m.active ? 'pill' : 'pill pill-quiet'}>
                  {m.active ? 'Active' : 'Dropped out'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isOrganizer ? (
        <section className="card">
          <h3>Not-allowed pairs</h3>
          <p className="muted">Pick two people who must not give to each other, for example a couple.</p>
          {event.exclusions.length === 0 ? (
            <p className="empty">No not-allowed pairs yet.</p>
          ) : (
            <ul className="member-list">
              {event.exclusions.map(([a, b]) => (
                <li key={`${a}-${b}`}>
                  {nameById[a] || a} and {nameById[b] || b}
                </li>
              ))}
            </ul>
          )}
          {event.status === 'open' ? (
            <form className="stack" onSubmit={onAddPair} style={{ marginTop: 12 }}>
              <label>
                First person
                <select value={personA} onChange={(e) => setPersonA(e.target.value)}>
                  <option value="">Pick someone</option>
                  {activeMembers.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Second person
                <select value={personB} onChange={(e) => setPersonB(e.target.value)}>
                  <option value="">Pick someone</option>
                  {activeMembers.map((m) => (
                    <option key={m.userId} value={m.userId}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <button className="btn btn-ghost" type="submit" disabled={busy}>
                Add not-allowed pair
              </button>
            </form>
          ) : (
            <p className="muted">The draw already happened, so pairs cannot be changed.</p>
          )}
        </section>
      ) : null}

      {isOrganizer ? (
        <section className="card">
          <h3>Draw</h3>
          <p className="muted">
            Makes one big circle. Nobody gets themselves. Not-allowed pairs are skipped. After this,
            even you cannot see other people’s matches.
          </p>
          <button
            className="btn btn-primary"
            type="button"
            onClick={onDraw}
            disabled={busy || event.status === 'drawn'}
          >
            {event.status === 'drawn' ? 'Already drawn' : busy ? 'Working…' : 'Draw'}
          </button>
        </section>
      ) : null}

      {isOrganizer ? (
        <section className="card">
          <h3>Someone dropped out</h3>
          <p className="muted">
            We will change as few assignments as possible. Only the people who got a new match are told.
          </p>
          <label>
            Member
            <select value={dropoutId} onChange={(e) => setDropoutId(e.target.value)}>
              <option value="">Pick someone</option>
              {activeMembers
                .filter((m) => m.userId !== event.organizerId)
                .map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.name}
                  </option>
                ))}
            </select>
          </label>
          <button
            className="btn btn-secondary"
            type="button"
            style={{ marginTop: 12 }}
            onClick={() => {
              setError('');
              if (!dropoutId) {
                setError('Pick the person who dropped out.');
                return;
              }
              setShowConfirm(true);
            }}
            disabled={busy}
          >
            Dropout
          </button>
        </section>
      ) : null}

      {showConfirm ? (
        <div className="modal-backdrop">
          <div className="modal">
            <h3>Confirm dropout</h3>
            <p className="muted">
              Remove {nameById[dropoutId] || 'this person'} and reconnect the gift circle with as few
              changes as possible?
            </p>
            <div className="stack">
              <button className="btn btn-secondary" type="button" onClick={confirmDropout} disabled={busy}>
                Yes, remove them
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => setShowConfirm(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
