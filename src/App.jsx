import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import HomePage from './pages/HomePage.jsx';
import CreateEventPage from './pages/CreateEventPage.jsx';
import JoinEventPage from './pages/JoinEventPage.jsx';
import EventPage from './pages/EventPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import RevealPage from './pages/RevealPage.jsx';

export default function App() {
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
