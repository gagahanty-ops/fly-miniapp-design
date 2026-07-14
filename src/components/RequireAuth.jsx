import { Navigate, useLocation } from 'react-router-dom';
import { isAuthenticated } from '../api';

const PUBLIC_PATHS = new Set(['/login', '/privacy', '/terms']);

export function RequireAuth({ children }) {
  const location = useLocation();
  if (PUBLIC_PATHS.has(location.pathname)) {
    return children;
  }
  if (isAuthenticated()) {
    return children;
  }
  return (
    <Navigate
      to="/login"
      replace
      state={{ from: location.pathname + location.search }}
    />
  );
}

export default RequireAuth;
