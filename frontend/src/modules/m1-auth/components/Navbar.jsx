// M1 – top bar; links depend on the role
import { NavLink, useNavigate } from 'react-router-dom';
import { CalendarDays, Ticket, LayoutDashboard, ScanLine, LogOut, PartyPopper } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const LINKS = {
  participant: [['/events', 'Events', CalendarDays], ['/my-registrations', 'My Registrations', Ticket]],
  organiser: [['/organiser', 'Dashboard', LayoutDashboard], ['/organiser/check-in', 'Check-in Desk', ScanLine]],
};

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-30 bg-indigo-900 text-white shadow">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
        <div className="flex items-center gap-2 text-lg font-bold">
          <PartyPopper className="h-5 w-5 text-amber-300" /> FestFlow
        </div>
        <nav className="flex flex-1 flex-wrap gap-1">
          {(LINKS[user?.role] || []).map(([to, label, Icon]) => (
            <NavLink key={to} to={to} end
              className={({ isActive }) => `flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-white/15 text-white' : 'text-indigo-200 hover:bg-white/10 hover:text-white'}`}>
              <Icon className="h-4 w-4" /> {label}
            </NavLink>
          ))}
        </nav>
        {user && (
          <div className="flex items-center gap-3 text-sm">
            <span className={`badge ${user.role === 'organiser' ? 'bg-amber-200 text-amber-900' : 'bg-emerald-200 text-emerald-900'}`}>{user.role}</span>
            <span className="hidden sm:inline">{user.name}</span>
            <button onClick={() => { logout(); navigate('/login'); }}
              className="flex items-center gap-1 rounded-md border border-white/30 px-2.5 py-1 hover:bg-white/10">
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
