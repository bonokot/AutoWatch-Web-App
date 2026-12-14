import { Outlet } from "react-router-dom";
import Sidebar from "./sidebar";
import Header from "./header";
import "../../pages/driverPortal.css";

//display the manager sidebar and shared header around the current page
function Layout() {
    return(
        <div className="app-layout">
            <Sidebar/>

            <div className="main-area">
                <Header/>

                <main className="page-content">
                    <Outlet/>
                </main>
            </div>
        </div>
    );
}

export default Layout;