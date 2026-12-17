import { Route, Routes } from 'react-router-dom';
import { Authenticator } from '@aws-amplify/ui-react';
import '@aws-amplify/ui-react/styles.css';
import { USE_FAKE } from './auth.js';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import CreateEventPage from './pages/CreateEventPage.jsx';
import JoinEventPage from './pages/JoinEventPage.jsx';
import EventPage from './pages/EventPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import RevealPage from './pages/RevealPage.jsx';

function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/create" element={<CreateEventPage />} />
        <Route path="/join" element={<JoinEventPage />} />
        <Route path="/join/:eventId" element={<JoinEventPage />} />
        <Route path="/event/:eventId" element={<EventPage />} />
        <Route path="/event/:eventId/wishlist" element={<WishlistPage />} />
        <Route path="/event/:eventId/reveal" element={<RevealPage />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  // Fake-data mode has no Cognito, so skip the login screen entirely.
  if (USE_FAKE) {
    return <AppRoutes />;
  }

  // The Authenticator shows sign-up / email verification / sign-in when
  // signed out, and renders the whole app (every page) only when signed in.
  return (
    <Authenticator>
      {() => <AppRoutes />}
    </Authenticator>
  );
}
