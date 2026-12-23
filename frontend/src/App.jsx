// CORE – every route in one place. Each module only plugs its pages in here.
import { Routes, Route, Navigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';

// M1
import { useAuth, homeFor } from './modules/m1-auth/context/AuthContext.jsx';
import ProtectedRoute from './modules/m1-auth/components/ProtectedRoute.jsx';
import Navbar from './modules/m1-auth/components/Navbar.jsx';
import LoginPage from './modules/m1-auth/pages/LoginPage.jsx';
import MyRegistrationsPage from './modules/m1-auth/pages/MyRegistrationsPage.jsx';
// M2
import EventCataloguePage from './modules/m2-catalogue/pages/EventCataloguePage.jsx';
// M3
import EventDetailPage from './modules/m3-registration/pages/EventDetailPage.jsx';
// M4
import OrganiserDashboardPage from './modules/m4-organiser/pages/OrganiserDashboardPage.jsx';
// M5
import CheckInDeskPage from './modules/m5-checkin-festbot/pages/CheckInDeskPage.jsx';
import FestBotWidget from './modules/m5-checkin-festbot/components/FestBotWidget.jsx';

export default function App() {
  const { user, booting } = useAuth();

  if (booting) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-500">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading FestFlow…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <Navbar />
      <Routes>
        <Route path="/login" element={user ? <Navigate to={homeFor(user)} replace /> : <LoginPage />} />

        {/* Participant-only screens */}
        <Route element={<ProtectedRoute role="participant" />}>
          <Route path="/events" element={<EventCataloguePage />} />
          <Route path="/events/:eventId" element={<EventDetailPage />} />
          <Route path="/my-registrations" element={<MyRegistrationsPage />} />
        </Route>

        {/* Organiser-only screens */}
        <Route element={<ProtectedRoute role="organiser" />}>
          <Route path="/organiser" element={<OrganiserDashboardPage />} />
          <Route path="/organiser/check-in" element={<CheckInDeskPage />} />
        </Route>

        <Route path="*" element={<Navigate to={user ? homeFor(user) : '/login'} replace />} />
      </Routes>

      {user?.role === 'participant' && <FestBotWidget />}
    </div>
  );
}
