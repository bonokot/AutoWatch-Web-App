import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMyBookings, getErrorMessage } from '../services/driverPortalApi';

//format booking timestamps using the device's local timezone
function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-ZA', {
        dateStyle: 'medium', timeStyle: 'short',
    }).format(date);
}

function DriverBookings() {
    //store the driver's bookings, request feedback and refresh counter
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [realoadCount, setReloadCount] = useState(0);

    //load the authenticated driver's bookings and ignore responses after leaving the page
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        fetchMyBookings().then((rows) => { 
            if (active) setBookings(rows); 
        })
            .catch((requestError) => { 
                if (active) setError(getErrorMessage(requestError)); 
            })
            .finally(() => { 
                if (active) setLoading(false); 
            });

        return () => { active = false; };
    }, [realoadCount]);
    
    return (
        <section className="card fleet_section" aria-labelledby="bookings_title">
            <div className="fleet_toolbar">
                {/*provide booking refresh and navigation to the vehicle fleet*/}
                <div>
                    <p className="portal_eyebrow">YOUR JOURNEYS</p>
                    <h2 id="bookings_title">My booking requests</h2>
                    <p>Track the status of the requests you have submitted. Times use your device’s local time zone.</p>
                </div>

                <div className="booking_actions">
                    <button type="button" className="aw_button aw_button_secondary" disabled={loading}
                        onClick={() => setReloadCount((count) => count + 1)}>
                            Refresh
                    </button>

                    <Link to="/fleet" className="aw_button">Book a vehicle</Link>
                </div>
            </div>

            {loading ? <p className="portal_empty" role="status">Loading your bookings…</p>
                : error ? <p className="portal_message portal_error" role="alert">{error}</p>
                : bookings.length === 0 ? 
                <div className="portal_empty">
                    {/*show loading, error or empty feedback before displaying the booking history*/}
                    <h3>No bookings yet</h3>
                    <p>Browse the fleet to request your first vehicle.</p>
                    <Link to="/fleet" className="aw_button">Explore the fleet</Link>
                </div>
                : 
                <div className="booking_table_scroll">
                    <table className="booking_table">
                        <caption className="visually_hidden">Your vehicle booking requests</caption>
                        <thead>
                            <tr>
                                <th scope="col">Vehicle</th>
                                <th scope="col">Purpose</th>
                                <th scope="col">From</th>
                                <th scope="col">Until</th>
                                <th scope="col">Status</th>
                            </tr>
                        </thead>

                        <tbody>{bookings.map((booking) => 
                            <tr key={booking.bookingId}>
                                <td>{booking.registration || `Vehicle ${booking.vehicleId ?? '—'}`}</td>
                                <td>{booking.purpose}</td>
                                <td>{formatDate(booking.startDate)}</td>
                                <td>{formatDate(booking.endDate)}</td>
                                <td>
                                    <span className={`portal_badge ${booking.status === 'APPROVED' ? 'portal_badge_available' : ''}`}>{booking.status.replaceAll('_', ' ')}</span>
                                </td>
                            </tr>)}
                        </tbody>
                    </table>
                </div>}
        </section>
    );
}

export default DriverBookings;
