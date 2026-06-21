import { Outlet, Navigate } from 'react-router';
import ScrollToTop from './ScrollToTop';

export default function MainLayout() {
  const role = localStorage.getItem('userRole')?.toLowerCase() || '';
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

  // ── Global Auth Guard / Auto-Redirect ──
  // Prevent Management/Staff roles from rendering or interacting with the Tourist Layout.
  if (isLoggedIn && role) {
    if (role === 'admin') {
      return <Navigate to="/admin" replace />;
    }
    if (role === 'employee') {
      return <Navigate to="/employee" replace />;
    }
    if (role === 'tourguide' || role === 'approvedguide') {
      return <Navigate to="/guide/dashboard" replace />;
    }
  }

  return (
    <>
      <ScrollToTop />
      <main className="flex-1">
        <Outlet />
      </main>
    </>
  );
}
