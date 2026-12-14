import {useEffect, useRef, useState} from 'react';

import { api } from '../services/api';

//extract a list from the API response and reject unexpected response formats
function readList(response) {
    const rows = Array.isArray(response) ? response : response?.data;

    if (!Array.isArray(rows)) {
        throw new Error('The server returned an invalid list.');
    }

    return rows;
}

//interpret timestamps without a timezone as Johannesburg time
function parseTime(value) {
    if (!value) return new Date(NaN);

    const text = String(value).replace(' ', 'T');
    const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(text);

    return new Date(hasTimezone ? text : `${text}+02:00`);
}

//convert timestamps into Johannesburg date and time values for form inputs
function localInput(value) {
    const date = value instanceof Date ? value : parseTime(value);

    if (!Number.isFinite(date.getTime())) return '';

    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Johannesburg',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23'
    }).formatToParts(date);

    const values = Object.fromEntries(
        parts.map(({ type, value: partValue }) => [type, partValue])
    );

    return `${values.year}-${values.month}-${values.day}` + `T${values.hour}:${values.minute}`;
}

function formatTime(value) {
    const date = parseTime(value);

    return Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat('en-ZA', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Africa/Johannesburg'
        }).format(date)
        : '—';
}

const emptyForm = {
    startDateTime: '',
    endDateTime: '',
    startOdometer: '',
    endOdometer: '',
    purpose: ''
};

const fieldStyle = {
    display: 'grid',
    gap: 8,
    fontSize: 12
};

const inputStyle = {
    width: '100%',
    minHeight: 44,
    padding: 10,
    border: '1px solid #d9e0e8',
    borderRadius: 8,
    font: 'inherit'
};

function DriverTrips() {
    const [bookings, setBookings] = useState([]);
    const [trips, setTrips] = useState([]);
    const [selectedId, setSelectedId] = useState('');
    const [form, setForm] = useState({ ...emptyForm });

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [reloadCount, setReloadCount] = useState(0);

    const submittingRef = useRef(false);

    //load the driver's bookings and recorded trips together
    useEffect(() => {
        let active = true;

        setLoading(true);
        setError('');

        Promise.all([
            api.get('/bookings/my'),
            api.get('/trips/my')
        ])
            .then(([bookingResponse, tripResponse]) => {
                const bookingRows = readList(bookingResponse);
                const tripRows = readList(tripResponse);

                if (!active) return;

                setBookings(bookingRows);
                setTrips(tripRows);
            })
            .catch((requestError) => {
                if (active) setError(requestError.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadCount]);

    //select approved bookings that can be used to record a completed journey
    const approvedBookings = bookings.filter((booking) =>
        String(booking.bookingStatus).toUpperCase() === 'APPROVED'
    );

    const selectedBookings = approvedBookings.find(
        (booking) => Number(booking.bookingId) === Number(selectedId)
    );

    //prepare the trip form from the selected booking, limiting the suggested end time to now
    function chooseBooking(value) {
        setSelectedId(value);
        setError('');
        setMessage('');

        const booking = approvedBookings.find(
            (row) => Number(row.bookingId) === Number(value)
        );

        if (!booking) {
            setForm({ ...emptyForm });
            return;
        }

        const bookedEnd = parseTime(booking.endDateTime);
        const actualEnd = new Date(
            Number.isFinite(bookedEnd.getTime())
                ? Math.min(Date.now(), bookedEnd.getTime())
                : Date.now()
        );

        setForm({
            ...emptyForm,
            purpose: booking.purpose || '',
            startDateTime: localInput(booking.startDateTime),
            endDateTime: localInput(actualEnd)
        });
    }

    function handleChange(event) {
        const { name, value } = event.target;

        setForm((current) => ({
            ...current,
            [name]: value
        }));
    }

    //validate trip times, prevent duplicate submissions and record the completed journey
    async function handleSubmit(event) {
        event.preventDefault();

        if (!selectedBookings || submittingRef.current) return;

        const startDate = parseTime(form.startDateTime);
        const endDate = parseTime(form.endDateTime);

        if (
            !Number.isFinite(startDate.getTime()) ||
            !Number.isFinite(endDate.getTime()) ||
            endDate.getTime() <= startDate.getTime()
        ) {
            setError('Enter valid start and end times.');
            return;
        }

        submittingRef.current = true;
        setSaving(true);
        setError('');
        setMessage('');

        try {
            await api.post(
                `/trips/bookings/${selectedBookings.bookingId}/complete`,
                {
                    startDateTime: startDate.toISOString(),
                    endDateTime: endDate.toISOString(),
                    startOdometerReading: form.startOdometer,
                    endOdometerReading: form.endOdometer,
                    tripPurpose: form.purpose.trim()
                }
            );

            setSelectedId('');
            setForm({ ...emptyForm });
            setMessage('Trip recorded. Your booking is now Completed.');
            setReloadCount((count) => count + 1);
        } catch (requestError) {
            setError(requestError.message || 'Unable to record the trip.');
        } finally {
            submittingRef.current = false;
            setSaving(false);
        }
    }

    return (
        <div>
            <section className="card" style={{ marginBottom: 24 }}>
                <div className="page-heading">
                    <div>
                        <h2>Record a completed journey</h2>
                        <p>
                            Choose an approved booking and enter your actual
                            journey details. Times are in Johannesburg time.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="btn btn-secondary"
                        disabled={loading || saving}
                        onClick={() => setReloadCount((count) => count + 1)}
                    >
                        Refresh
                    </button>
                </div>

                {message && <p role="status">{message}</p>}

                {error && (
                    <p className="error-message" role="alert">
                        {error}
                    </p>
                )}

                {loading ? <p>Loading your journeys…</p> : (
                    <label style={fieldStyle}>
                        Approved booking
                        <select
                            value={selectedId}
                            onChange={(event) => chooseBooking(event.target.value)}
                            style={inputStyle}
                            disabled={saving}
                        >
                            <option value="">Select a booking</option>

                            {approvedBookings.map((booking) => {
                                const startDate = parseTime(booking.startDateTime);

                                const unavailable = !Number.isFinite(startDate.getTime()) || startDate.getTime() > Date.now();

                                return (
                                    <option
                                        key={booking.bookingId}
                                        value={booking.bookingId}
                                        disabled={unavailable}
                                    >
                                        #{booking.bookingId}
                                        {' — '}
                                        Reg. No: {booking.registrationNumber}
                                        {' — '}
                                        {formatTime(booking.startDateTime)}
                                        {unavailable ? ' — Not started yet' : ''}
                                    </option>
                                );
                            })}
                        </select>
                    </label>
                )}

                {!loading && !approvedBookings.length && (
                    <p>No approved bookings are awaiting completion.</p>
                )}

                {selectedBookings && (
                    <form
                        onSubmit={handleSubmit}
                        style={{ marginTop: 24 }}
                    >
                        {/*collect actual journey times, odometer readings and the trip purpose*/}
                        <fieldset
                            disabled={saving}
                            style={{ border: 0, padding: 0, margin: 0 }}
                        >
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns:
                                    'repeat(auto-fit, minmax(220px, 1fr))',
                                gap: 18
                            }}>
                                {[
                                    [
                                        'startDateTime',
                                        'Actual start',
                                        'datetime-local'
                                    ],
                                    [
                                        'endDateTime',
                                        'Actual end',
                                        'datetime-local'
                                    ],
                                    [
                                        'startOdometer',
                                        'Opening odometer (km)',
                                        'number'
                                    ],
                                    [
                                        'endOdometer',
                                        'Closing odometer (km)',
                                        'number'
                                    ]
                                ].map(([name, label, type]) => (
                                    <label key={name} style={fieldStyle}>
                                        {label}
                                        <input
                                            name={name}
                                            type={type}
                                            value={form[name]}
                                            onChange={handleChange}
                                            required
                                            min={type === 'number' ? 0 : undefined}
                                            max={type === 'number'
                                                ? '99999999.99'
                                                : undefined}
                                            step={type === 'number'
                                                ? '0.01'
                                                : undefined}
                                            style={inputStyle}
                                        />
                                    </label>
                                ))}
                            </div>

                            <label style={{
                                ...fieldStyle,
                                marginTop: 18
                            }}>
                                Journey purpose
                                <textarea
                                    name="purpose"
                                    value={form.purpose}
                                    onChange={handleChange}
                                    maxLength={255}
                                    required
                                    rows={3}
                                    style={inputStyle}
                                />
                            </label>

                            <button type="submit" className="btn btn-primary" style={{ marginTop: 20 }}>
                                {saving ? 'Saving…' : 'Complete booking'}
                            </button>
                        </fieldset>
                    </form>
                )}
            </section>

            <section className="card">
                <h2>My recorded trips</h2>

                {!loading && trips.length === 0 ? (
                    <p>You have not recorded any trips yet.</p>
                ) : (
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', minWidth: 700 }}>
                            {/*display the driver's recorded journeys and distances*/}
                            <thead>
                                <tr>
                                    <th>Booking</th>
                                    <th>Vehicle</th>
                                    <th>Purpose</th>
                                    <th>Started</th>
                                    <th>Ended</th>
                                    <th>Distance</th>
                                </tr>
                            </thead>

                            <tbody>
                                {trips.map((trip) => (
                                    <tr key={trip.tripId}>
                                        <td>{trip.bookingId ?? 'Manual'}</td>
                                        <td>{trip.registrationNumber}</td>
                                        <td>{trip.tripPurpose}</td>
                                        <td>
                                            {formatTime(trip.startDateTime)}
                                        </td>
                                        <td>
                                            {formatTime(trip.endDateTime)}
                                        </td>
                                        <td>
                                            {Number(trip.distanceTravelled).toFixed(2)} km
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

export default DriverTrips;