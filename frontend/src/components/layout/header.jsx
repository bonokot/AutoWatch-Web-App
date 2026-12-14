import { useLocation, useNavigate } from 'react-router-dom';
import { readSession, clearSession } from '../../utilities/authenticationSession';

//map page routes to their header titles and descriptions
const pageNames = {
    '/dashboard': { title: 'Dashboard', subtitle: 'Your fleet at a glance' },
    '/bookings': { title: 'Bookings', subtitle: 'Review employee vehicle requests' },
    '/vehicles': { title: 'Vehicles', subtitle: 'Manage your vehicle fleet' },
    '/drivers': { title: 'Drivers', subtitle: 'Manage driver information' },
    '/allocations': { title: 'Vehicle Allocations', subtitle: 'Manage driver and vehicle allocations' },
    '/trips': { title: 'Trips', subtitle: 'Review recorded fleet trips' },
    '/maintenance': { title: 'Maintenance', subtitle: 'Schedule and track maintenance' },
    '/users': { title: 'Users', subtitle: 'Manage system users' },
    '/fleet': { title: 'Company Fleet', subtitle: 'Find a vehicle for your next work journey' },
    '/my-bookings': { title: 'My Bookings', subtitle: 'Track your vehicle requests' },
};

function Header() {
    const location = useLocation();
    const navigate = useNavigate();
    const session = readSession();
    const user = session?.user;

    //prepare the user's display name, initials, role and current page heading
    const firstName = user?.firstName ?? '';
    const lastName = user?.lastName ?? '';
    const fullName = `${firstName} ${lastName}`.trim() || user?.email || 'My account';
    const initials = `${firstName[0] || ''}${lastName[0] || ''}`.toUpperCase() || 'AW';
    const roleLabel = session?.role === 'DRIVER' ? 'Employee · Driver' : 'Fleet Manager';
    const page = pageNames[location.pathname] || { title: 'Auto Watch', subtitle: 'Company fleet' };
    //display today's date using Johannesburg time
    const today = new Intl.DateTimeFormat('en-ZA', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Johannesburg',
    }).format(new Date());

    //clear the stored session and return to login.
    function handleLogout() {
        clearSession();
        navigate('/login', { replace: true });
    }

    return (
        <header className="top-header">
            <div className="header-page-info"><h1>{page.title}</h1><p>{page.subtitle}</p></div>
            <div className="header-actions">
                <div className="header-date"><span className="date-dot" />{today}</div>
                <div className="header-divider" />
                <div className="profile-avatar" aria-hidden="true">{initials}</div>
                <div className="profile-info"><strong>{fullName}</strong><span>{roleLabel}</span></div>
                <button type="button" className="aw_button aw_button_secondary" onClick={handleLogout}>Logout</button>
            </div>
        </header>
    );
}

export default Header;
