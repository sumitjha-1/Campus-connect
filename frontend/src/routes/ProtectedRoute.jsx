import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext/AuthContext';

const Boot = () => <div className="au-boot" role="status" aria-label="Loading" />;

export default function ProtectedRoute({ children, role, approved = false }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Boot />;
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname + loc.search }} />;
  if (user.mustChangePassword && loc.pathname !== '/change-password') return <Navigate to="/change-password" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  if (approved && user.role !== 'admin' && user.verificationStatus !== 'approved') return <Navigate to="/account" replace />;
  return children;
}

export function GuestOnly({ children }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <Boot />;
  if (user) return <Navigate to={user.mustChangePassword ? '/change-password' : loc.state?.from || homeFor(user)} replace />;
  return children;
}