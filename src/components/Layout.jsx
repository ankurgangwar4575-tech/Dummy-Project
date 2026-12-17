import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { signOut } from 'aws-amplify/auth';
import { getCurrentUser } from '../api.js';
import { USE_FAKE } from '../auth.js';
import Snowflakes from './Snowflakes.jsx';

export default function Layout({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  return (
    <div className="app-shell">
      <Snowflakes />
      <header className="header">
        <Link className="brand" to="/">
          <h1>Secret Santa, Sorted</h1>
          <p>One circle. Fair gifts. Private reveals.</p>
        </Link>
        <div className="user-chip">
          {user ? (
            <>
              <span>Signed in as {user.name || user.email}</span>
              {!USE_FAKE ? (
                <button
                  className="btn btn-ghost btn-small"
                  type="button"
                  onClick={() => signOut()}
                >
                  Sign out
                </button>
              ) : null}
            </>
          ) : (
            'Signing in…'
          )}
        </div>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}
