import { useEffect, useState } from 'react';
import { fetchAllBookings, reviewBooking, getErrorMessage } from '../services/driverPortalApi';

//format booking timestamps for display in the device's local timezone
function formatDate(value) {
    if (!value) return '—';

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('en-ZA', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function ManagerBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [savingId, setSavingId] = useState(null);
    const [reloadCount, setReloadCount] = useState(0);

    //load booking requests when the page opens or refreshes
    useEffect(() => {
        let active = true;
        setLoading(true); setError('');

        fetchAllBookings().then((rows) => { 
            if (active) setBookings(rows); 
        })
            .catch((requestError) => { 
                if (active) setError(getErrorMessage(requestError)); 
            })
            .finally(() => { 
                if (active) setLoading(false); 
            });

        return () => { active = false; };
    }, [reloadCount]);

    //submit an approval or rejection and refresh the booking list after success
    async function handleReview(bookingId, decision) {
        if (savingId !== null) return;

        setSavingId(bookingId); 
        setError(''); 
        setMessage('');

        try {
            await reviewBooking(bookingId, decision);
            setMessage(decision === 'approve' ? 'Booking approved.' : 'Booking rejected.');
            setReloadCount((count) => count + 1);
        } 
        catch (requestError) { 
            setError(getErrorMessage(requestError)); 
        }
        finally { 
            setSavingId(null); 
        }
    }

    //filter booking requests by the selected status
    const visibleBookings = bookings.filter((booking) => statusFilter === 'ALL' || booking.status === statusFilter);

    return <section className="card fleet_section" aria-labelledby="manager_bookings_title">
        <div className="fleet_toolbar">
            <div>
                <p className="portal_eyebrow"> FLEET OPERATIONS</p>

                <h2 id="manager_bookings_title">Vehicle booking requests</h2>

                <p>Review employee requests. Approval checks for vehicle and driver conflicts.</p>
            </div>

            <button 
            type="button" 
            className="aw_button aw_button_secondary" 
            disabled={loading || savingId !== null}
            onClick={() => setReloadCount((count) => count + 1)}>
                Refresh
            </button>
        </div>

        <div className="fleet_filters">
            <label>
                <span className="visually_hidden">Filter bookings by status</span>
                <select 
                aria-label="Filter bookings by status" 
                value={statusFilter} 
                onChange={(event) => setStatusFilter(event.target.value)}>
                    <option value="ALL">All statuses</option>
                    
                    {['PENDING', 'COMPLETED', 'APPROVED', 'REJECTED', 'CANCELLED'].map((status) => <option key={status}>{status}</option>)}
                </select>
            </label>
        </div>

        {message && <p role="status" className="portal_message portal_success">{message}</p>}
        {error && <p role="alert" className="portal_message portal_error">{error}</p>}
        {loading ? <p className="portal_empty">Loading booking requests…</p>
            : visibleBookings.length === 0 ? <p className="portal_empty">No booking requests match this view.</p>
            : <div className="booking_table_scroll">
                <table className="booking_table">
                    {/*display booking details with review buttons for pending requests*/}
                    <thead>
                        <tr>
                            <th scope="col">Driver</th>
                            <th scope="col">Vehicle / purpose</th>
                            <th scope="col">From</th>
                            <th scope="col">Until</th>
                            <th scope="col">Status</th>
                            <th scope="col">Review</th>
                        </tr>
                    </thead>

                    <tbody>{visibleBookings.map((booking) => 
                        <tr key={booking.bookingId}>
                            <td>{booking.driverName}</td>
                            <td><strong>{booking.registration}</strong><br />{booking.purpose}</td>
                            <td>{formatDate(booking.startDate)}</td>
                            <td>{formatDate(booking.endDate)}</td>
                            <td>
                                <span className={`portal_badge ${booking.status === 'APPROVED' ? 'portal_badge_available' : booking.status === 'REJECTED' ? 'portal_badge_rejected' : ''}`}>{booking.status}</span>
                            </td>
                            <td>{booking.status === 'PENDING' ? <div className="portal_review_actions">
                                <button type="button" className="aw_button" disabled={savingId !== null} onClick={() => handleReview(booking.bookingId, 'approve')}
                                    aria-label={`Approve booking ${booking.bookingId}`}>{savingId === booking.bookingId ? 'Saving…' : 'Approve'}</button>
                                <button type="button" className="aw_button aw_button_secondary" disabled={savingId !== null} onClick={() => handleReview(booking.bookingId, 'reject')}
                                    aria-label={`Reject booking ${booking.bookingId}`}>Reject</button>
                            </div> : 'Reviewed'}</td>
                        </tr>)}
                    </tbody>
                </table>
            </div>}
    </section>;
}

export default ManagerBookings;