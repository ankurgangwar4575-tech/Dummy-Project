import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { signOut } from 'aws-amplify/auth';
import { getCurrentUser } from '../api.js';
import { USE_FAKE } from '../auth.js';
import Snowflakes from './Snowflakes.jsx';
import { ToastProvider } from './Toast.jsx';

function BrandMark() {
  return (
    <svg width="34" height="34" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect x="6" y="20" width="36" height="22" rx="4" fill="#d9a441" />
      <rect x="6" y="14" width="36" height="9" rx="3" fill="#1e5c3a" />
      <rect x="21" y="14" width="6" height="28" fill="#f3d488" />
      <path d="M24 14c-5-7-12-4-12-4s2 7 7 7h5zm0 0c5-7 12-4 12-4s-2 7-7 7h-5z" fill="#f7ecd7" />
    </svg>
  );
}

export default function Layout({ children }) {
  const [user, setUser] = useState(null);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  return (
    <ToastProvider>
      <div className="app-shell">
        <Snowflakes />
        <header className="header">
          <Link className="brand" to="/">
            <BrandMark />
            <span>
              <h1>Secret Santa, Sorted</h1>
              <p>Draw names. Keep secrets. Spread joy.</p>
            </span>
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
    </ToastProvider>
  );
}
