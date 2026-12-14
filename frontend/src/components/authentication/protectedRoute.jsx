import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { readSession, normaliseRole, getHomePath } from '../../utilities/authenticationSession';

function ProtectedRoute({ allowedRoles }) {
    const location = useLocation();
    const session = readSession();

    //redirect visitors without a stored session to login and remember the requested location
    if (!session) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    //redirect users outside the permitted roles to their own home page
    if (allowedRoles && !allowedRoles.map(normaliseRole).includes(session.role)) {
        return <Navigate to={getHomePath(session.role)} replace />;
    }

    //render the requested child route after the session and role checks pass
    return <Outlet />;
}

export default ProtectedRoute;
