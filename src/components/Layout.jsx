import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCurrentUser } from '../api.js';
import Snowflakes from './Snowflakes.jsx';

export default function Layout({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getCurrentUser().then(setUser);
  }, []);

  return (
    <div className="app-shell">
      <Snowflakes />
      <header className="header">
        <Link className="brand" to="/">
          <h1>Secret Santa, Sorted</h1>
          <p>One circle. Fair gifts. Private reveals.</p>
        </Link>
        <div className="user-chip">{user ? `Signed in as ${user.name}` : 'Signing in…'}</div>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}
