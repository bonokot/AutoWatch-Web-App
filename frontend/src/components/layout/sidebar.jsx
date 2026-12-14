import { NavLink } from "react-router-dom";

//define the manager navigation labels, routes and icons.
const navigation = [
    {label: 'Dashboard', path: '/dashboard', icon: '⌂'},
    {label: 'Bookings', path: '/bookings', icon: '▤'},
    {label: 'Vehicles', path: '/vehicles', icon: '▣'},
    {label: 'Drivers', path: '/drivers', icon: '♙'},
    {label: 'Trips', path: '/trips', icon: '↗'},
    {label: 'Maintenance', path: '/maintenance', icon: '⚙'},
    {label: 'Users', path: '/users', icon: '♧'}
];

function Sidebar() {
    return(
        <aside className="sidebar">
            <div className="sidebar-brand">
                <div className="brand-mark">A</div>

                <div>
                    <h2>Auto Watch</h2>
                    <p>Fleet Management</p>
                </div>

                
            </div>
            <div className="sidebar-section-label">
                WORKSPACE
            </div>

            <nav className="sidebar-navigation">
                {/*generate navigation links and highlight the current page*/}
                {navigation.map((item) => (
                    <NavLink key={item.path} to={item.path} className={({ isActive: is_active }) => 
                    `nav-link ${is_active ? 'active' : ''}`}>
                        <span className="nav-icon">{item.icon}</span>
                        <span>{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-footer-icon">?</div>

                <div>
                    <strong>Auto Watch</strong>
                    <p>Fleet Administration</p>
                </div>
            </div>
        </aside>
    );
}

export default Sidebar;