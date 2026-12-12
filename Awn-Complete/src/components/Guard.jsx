import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loading } from './Shared';
// Role-based protected route: to login if signed out, to the user's own dashboard if the role is wrong
export default function Guard({ role, children }) {
  const { user, profile, loading, dashboardPath } = useAuth();
  if (loading) return <div className="page"><Loading /></div>;
  if (!user || !dashboardPath) return <Navigate to="/login" replace />;
  if (role && profile.role !== role) return <Navigate to={dashboardPath} replace />;
  return children;
}
