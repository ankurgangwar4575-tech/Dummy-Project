import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  addWishlistItem,
  deleteWishlistItem,
  getMyWishlist,
  updateWishlistItem,
} from '../api.js';

export default function WishlistPage() {
  const { eventId } = useParams();
  const [items, setItems] = useState([]);
  const [newText, setNewText] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    const list = await getMyWishlist(eventId);
    setItems(list);
  }

  useEffect(() => {
    setLoading(true);
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [eventId]);

  async function onAdd(e) {
    e.preventDefault();
    setError('');
    try {
      const list = await addWishlistItem(eventId, newText);
      setItems(list);
      setNewText('');
    } catch (err) {
      setError(err.message);
    }
  }

  async function onSaveEdit(itemId) {
    setError('');
    try {
      const list = await updateWishlistItem(eventId, itemId, editingText);
      setItems(list);
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function onDelete(itemId) {
    setError('');
    try {
      const list = await deleteWishlistItem(eventId, itemId);
      setItems(list);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="card">
      <h2>My wishlist</h2>
      <p className="muted">Only you and the person who draws you will see this after the reveal.</p>
      {error ? <p className="banner banner-error">{error}</p> : null}
      {loading ? <p className="muted">Loading your wishlist…</p> : null}

      {!loading && items.length === 0 ? (
        <p className="empty">Your list is empty. Add a gift idea below.</p>
      ) : (
        <div className="stack">
          {items.map((item) => (
            <div className="wish-item" key={item.id}>
              {editingId === item.id ? (
                <>
                  <input
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                  />
                  <button className="btn btn-primary btn-small" type="button" onClick={() => onSaveEdit(item.id)}>
                    Save
                  </button>
                  <button className="btn btn-ghost btn-small" type="button" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <span style={{ flex: 1 }}>{item.text}</span>
                  <button
                    className="btn btn-ghost btn-small"
                    type="button"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditingText(item.text);
                    }}
                  >
                    Edit
                  </button>
                  <button className="btn btn-secondary btn-small" type="button" onClick={() => onDelete(item.id)}>
                    Delete
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      <form className="stack" onSubmit={onAdd} style={{ marginTop: 16 }}>
        <label>
          New item
          <input
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="A red mug"
          />
        </label>
        <button className="btn btn-primary" type="submit">
          Add item
        </button>
        <Link className="btn btn-ghost" to={`/event/${eventId}`}>
          Back to event
        </Link>
      </form>
    </section>
  );
}
