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
              <details className="profile-menu">
                <summary aria-label="Open profile menu">
                  <span className="profile-avatar" aria-hidden="true">
                    {(user.name || user.email || '?').slice(0, 1).toUpperCase()}
                  </span>
                  <span className="profile-copy">
                    <small>Signed in as</small>
                    <strong>{user.name || user.email}</strong>
                  </span>
                  <span className="chevron" aria-hidden="true">⌄</span>
                </summary>
                <div className="profile-popover">
                  <span className="profile-email">{user.email || user.name}</span>
                  {!USE_FAKE ? (
                    <button className="profile-signout" type="button" onClick={() => signOut()}>
                      Sign out
                    </button>
                  ) : (
                    <span className="profile-demo">Demo mode</span>
                  )}
                </div>
              </details>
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
