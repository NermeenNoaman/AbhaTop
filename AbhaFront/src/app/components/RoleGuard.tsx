import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router';

/**
 * Returns the current user's role from localStorage.
 * Normalised to lowercase for easy comparison.
 */
export function getUserRole(): string {
  return (localStorage.getItem('userRole') || 'tourist').toLowerCase().trim();
}

/**
 * Returns true if the user is currently logged in.
 */
export function isLoggedIn(): boolean {
  return localStorage.getItem('isLoggedIn') === 'true';
}

// ─── Redirect helpers ─────────────────────────────────────────────────────────

/** Where each role should be sent when they land on a page they're not allowed to see. */
function getDashboardPath(role: string): string {
  switch (role) {
    case 'admin': return '/admin/souvenirs';
    case 'employee': return '/employee/dashboard';
    case 'tourguide': return '/guide/dashboard';
    default: return '/';          // Tourist → home page
  }
}

// ─── Guard Components ─────────────────────────────────────────────────────────

/**
 * PublicOnlyGuard
 * Wraps the tourist / public routes (MainLayout children).
 * - If the user is NOT logged in → allow through (guest / tourist).
 * - If the user IS logged in AND role is "tourist" → allow through.
 * - Otherwise (admin / employee / guide) → redirect to their dashboard.
 */
export function PublicOnlyGuard() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoggedIn()) return;               // guests can view public pages

    const role = getUserRole();
    if (role === 'tourist') return;          // tourists can view public pages

    // Any other role → redirect to their dashboard
    navigate(getDashboardPath(role), { replace: true });
  }, [navigate]);

  return <Outlet />;
}

/**
 * AdminGuard
 * Protects /admin/* routes.
 * Only "admin" role is allowed.
 */
export function AdminGuard() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login', { replace: true });
      return;
    }
    const role = getUserRole();
    if (role !== 'admin') {
      navigate(getDashboardPath(role), { replace: true });
    }
  }, [navigate]);

  return <Outlet />;
}

/**
 * EmployeeGuard
 * Protects /employee/* routes.
 * Only "employee" role is allowed.
 */
export function EmployeeGuard() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login', { replace: true });
      return;
    }
    const role = getUserRole();
    if (role !== 'employee') {
      navigate(getDashboardPath(role), { replace: true });
    }
  }, [navigate]);

  return <Outlet />;
}

/**
 * GuideGuard
 * Protects /guide/dashboard route.
 * Only "tourguide" role is allowed.
 */
export function GuideGuard() {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate('/login', { replace: true });
      return;
    }
    const role = getUserRole();
    if (role !== 'tourguide') {
      navigate(getDashboardPath(role), { replace: true });
    }
  }, [navigate]);

  return <Outlet />;
}
