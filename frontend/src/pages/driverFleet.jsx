import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import VehicleImage from '../components/vehicleImage';
import '../styles/vehicleImages.css';
import { fetchFleet, submitBooking, validateBooking, getErrorMessage } from '../services/driverPortalApi';

//display the booking request form for the selected vehicle
function BookingDialog({ vehicle, onClose, onSuccess }) {
    const dialogRef = useRef(null);
    const [purpose, setPurpose] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    //open the dialog and restore the previous keyboard focus when it closes
    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;
        dialog.showModal();
        return () => { dialog.close(); previousFocus?.focus(); };
    }, []);

    //validate the journey details and submit the booking request
    async function handleSubmit(event) {
        event.preventDefault();

        if (saving) return;

        //records booking information
        console.log(vehicle.vehicleId);
        const booking = { vehicleId: vehicle.vehicleId, purpose, startDate, endDate };
        const validationError = validateBooking(booking);

        //error if booking info is invalid
        if (validationError) { 
            setError(validationError); 
            return; 
        }

        setError('');
        setSaving(true);

        //submits the booking
        try {
            await submitBooking(booking);
            onSuccess();
        } catch (requestError) {
            setError(getErrorMessage(requestError));
        } finally {
            setSaving(false);
        }
    }

    return (
        <dialog ref={dialogRef} className="booking_dialog" aria-labelledby="booking_title"
            onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
            <div className="booking_dialog_heading">
                <div>
                    <p className="portal_eyebrow">PLAN A JOURNEY</p>
                    <h2 id="booking_title">Request a booking</h2>
                </div>

                <button type="button" className="dialog_close" aria-label="Close booking form" disabled={saving} onClick={onClose}>
                    ×
                </button>
            </div>

            <p>{vehicle.make} {vehicle.model} · {vehicle.registration}</p>

            {/*form to handle booking requests from employees*/}
            <form className="booking_form" onSubmit={handleSubmit}>
                <label>Trip purpose
                    <textarea 
                    value={purpose} 
                    onChange={(event) => setPurpose(event.target.value)}
                    required 
                    maxLength={500} 
                    rows={3} disabled={saving} 
                    autoFocus placeholder="e.g. Team-building in Randburg" />
                </label>

                <div className="booking_dates">
                    <label>Start date and time
                        <input type="datetime-local" value={startDate} required disabled={saving}
                            onChange={(event) => setStartDate(event.target.value)} />
                    </label>

                    <label>End date and time
                        <input type="datetime-local" value={endDate} required disabled={saving} min={startDate || undefined}
                            onChange={(event) => setEndDate(event.target.value)} />
                    </label>
                </div>

                <p className="portal_note">Times use your device’s local time zone. Your manager will review the request before the vehicle is allocated.</p>

                {error && <p className="portal_message portal_error" role="alert">{error}</p>}
                <div className="booking_actions">
                    <button type="button" className="aw_button aw_button_secondary" onClick={onClose} disabled={saving}>Cancel</button>
                    <button type="submit" className="aw_button" disabled={saving}>{saving ? 'Submitting…' : 'Submit request'}</button>
                </div>
            </form>
        </dialog>
    );
}

function DriverFleet() {
    const [vehicles, setVehicles] = useState([]);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [reloadCount, setReloadCount] = useState(0);

    //load the fleet when the page opens or refreshes
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        fetchFleet().then((rows) => { 
            if (active) setVehicles(rows); 
        })
            .catch((requestError) => { 
                if (active) setError(getErrorMessage(requestError)); 
            })
            .finally(() => { 
                if (active) setLoading(false); 
            });

        return () => { active = false; };
    }, [reloadCount]);

    //filter vehicles by search text and status and prepare the available filter options
    const searchText = search.trim().toLowerCase();
    const visibleVehicles = vehicles.filter((vehicle) =>
        `${vehicle.make} ${vehicle.model} ${vehicle.registration}`.toLowerCase().includes(searchText)
        && (statusFilter === 'ALL' || vehicle.status === statusFilter));
    const statuses = [...new Set(vehicles.map((vehicle) => vehicle.status))].sort();

    //close the booking form and confirm that the request was submitted
    function handleBookingSuccess() {
        setSelectedVehicle(null);
        setSuccess('Your booking request was submitted. Check My Bookings for its status.');
    }

    return (
        <div className="driver_fleet_page">
            <section className="portal_welcome">
                <div>
                    <p className="portal_eyebrow">YOUR NEXT JOURNEY STARTS HERE</p>
                    <h2>A vehicle for every workday.</h2>
                    <p>Explore the company fleet and request a vehicle for your next work journey.</p>
                </div>

                <Link className="aw_button portal_light_button" to="/my-bookings">View my bookings →</Link>
            </section>

            {success && <p className="portal_message portal_success" role="status">{success} <Link to="/my-bookings">View bookings</Link></p>}

            <section className="card fleet_section" aria-labelledby="fleet_title">
                {/*display fleet filters and vehicle cards with booking actions*/}
                <div className="fleet_toolbar">
                    <div>
                        <h2 id="fleet_title">Explore the fleet</h2>

                        <p>Requests are subject to availability for your dates and manager approval.</p>
                    </div>

                    <button className="aw_button aw_button_secondary" type="button" disabled={loading}
                        onClick={() => setReloadCount((count) => count + 1)}>
                            Refresh
                    </button>
                </div>

                <div className="fleet_filters">
                    <label>
                        <span className="visually_hidden">Search vehicles</span>

                        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search make, model or registration" />
                    </label>

                    <label>
                        <span className="visually_hidden">Filter by vehicle status</span>

                        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                            <option value="ALL">All statuses</option>

                            {statuses.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
                        </select>
                    </label>
                </div>

                {loading ? <p className="portal_empty" role="status">Loading company vehicles…</p>
                    : error ? <p className="portal_message portal_error" role="alert">{error}</p>
                    : visibleVehicles.length === 0 ? <p className="portal_empty">{vehicles.length ? 'No vehicles match your filters.' : 'No vehicles have been added to the company fleet yet.'}</p>
                    : <div className="fleet_grid">
                        {visibleVehicles.map((vehicle) => (
                            <article className="fleet_vehicle_card" key={vehicle.vehicleId ?? vehicle.registration}>
                                <VehicleImage vehicleId={vehicle.vehicleId}
                                    alt={`${vehicle.make} ${vehicle.model}`}
                                    revision={reloadCount} />

                                <div className="fleet_vehicle_details">
                                    <span className={`portal_badge ${vehicle.status === 'AVAILABLE' ? 'portal_badge_available' : ''}`}>
                                        {vehicle.status.replaceAll('_', ' ')}
                                    </span>
                                    
                                    <h3 title={`${vehicle.make} ${vehicle.model}`}>
                                        {vehicle.make} {vehicle.model}
                                    </h3>

                                    <p>{vehicle.registration || 'Registration not provided'}{vehicle.year ? ` · ${vehicle.year}` : ''}</p>

                                    <button type="button" className="aw_button" disabled={!['AVAILABLE', 'ALLOCATED'].includes(vehicle.status) || vehicle.vehicleId == null}
                                        onClick={() => { setSuccess(''); setSelectedVehicle(vehicle); }}>
                                        {['AVAILABLE', 'ALLOCATED'].includes(vehicle.status) ? 'Request booking' : 'Currently unavailable'}
                                    </button>
                                </div>
                            </article>
                        ))}
                    </div>}
            </section>

            {selectedVehicle && <BookingDialog vehicle={selectedVehicle} onClose={() => setSelectedVehicle(null)} onSuccess={handleBookingSuccess} />}
        </div>
    );
}

export default DriverFleet;
