import {BrowserRouter, Routes, Route, Navigate} from 'react-router-dom';
import Allocations from './pages/allocations';
import Dashboard from './pages/dashboard';
import Drivers from './pages/drivers';
import Maintenance from './pages/maintenance';
import Trips from './pages/trips';
import Users from './pages/users';
import Vehicles from './pages/vehicles';

import Layout from './components/layout/layout';

function App() {
  return(
    <BrowserRouter>
      <Routes>
        <Route element={<Layout/>}>
          <Route path="/" element={<Navigate to="/dashboard"/>}/>
          <Route path="/allocations" element={<Allocations/>}/>
          <Route path="/dashboard" element={<Dashboard/>}/>
          <Route path="/drivers" element={<Drivers/>}/>
          <Route path="/maintenance" element={<Maintenance/>}/>
          <Route path="/trips" element={<Trips/>}/>
          <Route path="/users" element={<Users/>}/>
          <Route path="/Vehicles" element={<Vehicles/>}/>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;