import { useLocation } from "react-router-dom";

const pageNames = {
    '/dashboard': {title: 'Dashboard',  subtitle: 'Your fleet at a glance'},
    '/vehicles': {title: 'Vehicles', subtitle: 'Manage your vehicle fleet'},
    '/drivers': {title: 'Drivers', subtitle: 'Manage driver information'},
    '/allocations': {title: 'Vehicle Allocations', subtitle: 'Manage driver and vehicle allocations'},
    '/trips': {title: 'Trips', subtitle: 'Get an overview of your fleet\'s recorded trips'},
    '/maintenance': {title: 'Maintenance', subtitle: 'Schedule and track vehicle maintenance'},
    'users': {title: 'Users', subtitle: 'Manage system users'}
};

function Header() {
    const location = useLocation();

    const page = pageNames[location.pathname] || {title: 'Fleet Management', subtitle: 'Manage your fleet operations'};

    const today = new Intl.DateTimeFormat('en-ZA', {day: 'numeric', month: 'short', year: 'numeric'}).format(new Date());

    return(
        <header className="top-header">
            <div className="header-page-info">
                <h1>{page.title}</h1>
                <p>{page.subtitle}</p>
            </div>

            <div className="header-actions">
                <div className="header-date">
                    <span className="date-dot"></span>
                    {today}
                </div>

                <div className="header-divider"></div>
                <div className="profile-avatar">FM</div>
                <div className="profile-info">
                    <strong>Fleet Manager</strong>
                    <span>Administrator</span>
                </div>
            </div>
        </header>
    );
}

export default Header;