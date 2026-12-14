import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/layout/layout';
import DriverLayout from './components/layout/driverLayout';
import ProtectedRoute from './components/authentication/protectedRoute';
import { readSession, getHomePath, managerRoles } from './utilities/authenticationSession';
import Login from './pages/login';
import Dashboard from './pages/dashboard';
import ManagerBookings from './pages/managerBookings';
import Vehicles from './pages/vehicles';
import Drivers from './pages/drivers';
import Trips from './pages/trips';
import Maintenance from './pages/maintenance';
import Users from './pages/users';
import Unauthorised from './pages/unauthorised';
import DriverFleet from './pages/driverFleet';
import DriverBookings from './pages/driverBookings';
import DriverTrips from './pages/driverTrips';
import AccountSettings from './pages/accountSettings';

//redirect visitors to their role's home page or the login screen.
function LandingRedirect() {
    const session = readSession();
    return <Navigate to={session ? getHomePath(session.role) : '/login'} replace/>;
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<LandingRedirect/>}/>
                <Route path="/login" element={<Login/>}/>
                <Route path="/unauthorised" element={<Unauthorised/>}/>

                {/*group manager pages under the protected manager layout*/}
                <Route element={<ProtectedRoute allowedRoles={managerRoles}/>}>
                    <Route element={<Layout/>}>
                        <Route path="/dashboard" element={<Dashboard/>}/>
                        <Route path="/bookings" element={<ManagerBookings/>}/>
                        <Route path="/vehicles" element={<Vehicles/>}/>
                        <Route path="/drivers" element={<Drivers/>}/>
                        <Route path="/allocations" element={<Navigate to="/bookings" replace/>}/>
                        <Route path="/trips" element={<Trips/>}/>
                        <Route path="/maintenance" element={<Maintenance/>}/>
                        <Route path="/users" element={<Users/>}/>
                    </Route>
                </Route>

                {/*group driver pages under the protected employee layout*/}
                <Route element={<ProtectedRoute allowedRoles={['Driver']}/>}>
                    <Route element={<DriverLayout/>}>
                        <Route path="/fleet" element={<DriverFleet/>}/>
                        <Route path="/my-bookings" element={<DriverBookings/>}/>
                        <Route path="/my-trips" element={<DriverTrips/>}/>
                        <Route path='/account-settings' element={<AccountSettings/>}/>
                    </Route>
                </Route>

                {/*redirect unknown URLs according to the current session*/}
                <Route path="*" element={<LandingRedirect/>}/>
            </Routes>
        </BrowserRouter>
    );
}

export default App;