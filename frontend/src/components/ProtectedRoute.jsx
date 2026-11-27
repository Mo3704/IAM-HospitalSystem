import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LoadingSpinner from './LoadingSpinner';

// Protected Route - requires authentication
export const ProtectedRoute = ({ children }) => {
    const { authenticated, loading } = useAuth();

    if (loading) {
        return <LoadingSpinner message="Checking authentication..." />;
    }

    if (!authenticated) {
        return <Navigate to="/login" replace />;
    }

    return children ? children : <Outlet />;
};

// Role-based Route - requires specific roles
export const RoleRoute = ({ roles, children }) => {
    const { authenticated, loading, hasRole } = useAuth();

    if (loading) {
        return <LoadingSpinner message="Checking permissions..." />;
    }

    if (!authenticated) {
        return <Navigate to="/login" replace />;
    }

    const hasRequiredRole = Array.isArray(roles)
        ? roles.some(role => hasRole(role))
        : hasRole(roles);

    if (!hasRequiredRole) {
        return <Navigate to="/unauthorized" replace />;
    }

    return children ? children : <Outlet />;
};

export default ProtectedRoute;
