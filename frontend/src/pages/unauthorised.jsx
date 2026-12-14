import { Link } from 'react-router-dom';
import { readSession, getHomePath } from '../utilities/authenticationSession';

//display an access-denied message with a link to the user's workspace or login page
function Unauthorised() {
    const session = readSession();
    return <main className="portal_empty"><h1>Access denied</h1>
        <p>You are not authorised to access this page.</p>
        <Link className="aw_button" to={session ? getHomePath(session.role) : '/login'}>Return to my workspace</Link>
    </main>;
}

export default Unauthorised;
