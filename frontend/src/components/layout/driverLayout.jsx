import { NavLink, Outlet } from 'react-router-dom';
import Header from './header';
import '../../pages/driverPortal.css';

//provide the shared layout for employee pages.
function DriverLayout() {
    return (
        <div className="app-layout driver_portal">
            <aside className="sidebar driver_sidebar">
                <div className="sidebar-brand">
                    <div className="brand-mark">A</div>
                    <div>
                        <h2>Auto Watch</h2>
                        <p>Employee Portal</p>
                    </div>
                </div>

                <div className="sidebar-section-label">YOUR JOURNEYS</div>

                <nav className="sidebar-navigation" aria-label="Employee navigation">
                    {/*link to driver pages and highlight the active navigation item*/}
                    <NavLink to="/fleet" className={({ isActive: isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <span className="nav-icon" aria-hidden="true">▣</span>
                        <span>Company Fleet</span>
                    </NavLink>

                    <NavLink to="/my-bookings" className={({ isActive: isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <span className="nav-icon" aria-hidden="true">▤</span>
                        <span>My Bookings</span>
                    </NavLink>

                    <NavLink to="/my-trips" className={({ isActive: is_active }) => `nav-link ${is_active ? 'active' : ''}`}>
                        <span className="nav-icon" aria-hidden="true">↗</span>
                        <span>My Trips</span>
                    </NavLink>

                    <NavLink to="/account-settings" className={({ isActive: is_active }) => `nav-link ${is_active ? 'active' : ''}`}>
                        <span className="nav-icon" aria-hidden="true">⚙</span>
                        <span>Account Settings</span>
                    </NavLink>
                </nav>

                <div className="sidebar-footer">
                    <div className="sidebar-footer-icon" aria-hidden="true">A</div>
                    <div>
                        <strong>Plan your next journey</strong>
                        <p>Bookings require manager approval.</p>
                    </div>
                </div>
            </aside>

            <div className="main-area">
                <Header />
                <main className="page-content">
                    {/*render the selected driver page beneath the shared header*/}
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

export default DriverLayout;
