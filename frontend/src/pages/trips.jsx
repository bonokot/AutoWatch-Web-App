import {useEffect, useState} from 'react';
import { api } from '../services/api';

const companyTimezone = 'Africa/Johannesburg';

const dateFormatter = new Intl.DateTimeFormat('en-ZA', {
    timeZone: companyTimezone,
    dateStyle: 'medium',
    timeStyle: 'short',
});

const numberFormatter = new Intl.NumberFormat('en-ZA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});

//read trip timestamps and interpret values without a timezone as Johannesburg time
function parseDate(value) {
    if (!value || typeof value !== 'string') return null;

    let dateText = value.trim().replace(' ', 'T');

    // Interpret MySQL datetimes without an offset as South African time.
    if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(dateText)) {
        dateText += '+02:00';
    }

    const date = new Date(dateText);

    return Number.isFinite(date.getTime()) ? date : null;
}

function formatDate(value) {
    const date = parseDate(value);
    return date ? dateFormatter.format(date) : '—';
}

function dateKey(value) {
    const date = parseDate(value);
    if (!date) return '';

    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: companyTimezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(date);

    const getPart = (type) =>
        parts.find((part) => part.type === type)?.value;

    return `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
}

function numericValue(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    const number = Number(value);
    return Number.isFinite(number) ? number : null;
}

//use the recorded distance or calculate it from the opening and closing odometer readings
function tripDistance(trip) {
    const recordedDistance = numericValue(trip.distanceTravelled);

    if (recordedDistance !== null) return recordedDistance;

    const opening = numericValue(trip.startOdometerReading);
    const closing = numericValue(trip.endOdometerReading);

    return opening !== null && closing !== null ? closing - opening : null;
}

function formatNumber(value) {
    const number = numericValue(value);
    return number === null ? '—' : numberFormatter.format(number);
}

function driverName(trip) {
    return [trip.firstName, trip.lastName]
        .filter(Boolean)
        .join(' ')
        .trim() || `Driver ${trip.driverId}`;
}

function Trips() {
    const [trips, setTrips] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [untilDate, setUntilDate] = useState('');
    const [reloadCount, setReloadCount] = useState(0);

    //load and validate trip records while ignoring responses after leaving the page
    useEffect(() => {
        let active = true;

        setLoading(true);
        setError('');

        api.get('/trips')
            .then((result) => {
                const rows = Array.isArray(result) ? result : result?.data;

                if (
                    !Array.isArray(rows) ||
                    rows.some((row) => !row || row.tripId == null)
                ) {
                    throw new Error('The server returned an invalid trip list.');
                }

                if (active) setTrips(rows);
            })
            .catch((requestError) => {
                if (!active) return;

                setTrips([]);
                setError(
                    requestError.message || 'Unable to load trips.'
                );
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [reloadCount]);

    //check the selected date range and filter trips by search text and local start date
    const invalidRange = Boolean(
        fromDate && untilDate && fromDate > untilDate
    );

    const searchText = search.trim().toLowerCase();

    const visibleTrips = invalidRange ? [] : trips.filter((trip) => {
        const searchableText = [
            trip.tripId,
            driverName(trip),
            trip.registrationNumber,
            trip.make,
            trip.model,
            trip.tripPurpose,
        ].filter((value) => value != null).join(' ').toLowerCase();

        const startedOn = dateKey(trip.startDateTime);

        return searchableText.includes(searchText) &&
            (!fromDate || (startedOn && startedOn >= fromDate)) &&
            (!untilDate || (startedOn && startedOn <= untilDate));
    });

    //calculate distance and unique driver and vehicle totals for the filtered trips
    const totalDistance = visibleTrips.reduce((total, trip) => {
        const distance = tripDistance(trip);

        return total + (
            distance !== null && distance >= 0
                ? Math.round(distance * 100)
                : 0
        );
    }, 0) / 100;

    const driverCount = new Set(
        visibleTrips.map((trip) => trip.driverId)
    ).size;

    const vehicleCount = new Set(
        visibleTrips.map((trip) => trip.vehicleId)
    ).size;

    const statistics = [
        ['Recorded trips', visibleTrips.length],
        ['Distance travelled', `${formatNumber(totalDistance)} km`],
        ['Drivers', driverCount],
        ['Vehicles', vehicleCount],
    ];

    function clearFilters() {
        setSearch('');
        setFromDate('');
        setUntilDate('');
    }

    return (
        <div className="trips_page">
            <div className="page-heading">
                <div>
                    <h1>Fleet trips</h1>
                    <p>
                        Review recorded journeys across your company fleet.
                    </p>
                </div>

                <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={loading}
                    onClick={() => setReloadCount((count) => count + 1)}
                >
                    {loading ? 'Refreshing…' : 'Refresh'}
                </button>
            </div>

            <section className="stats-grid" aria-label="Matching trip totals">
                {statistics.map(([label, value]) => (
                    <div className="stat-card" key={label}>
                        <p className="stat-label">{label}</p>
                        <div className="stat-value">
                            {loading || error || invalidRange ? '—' : value}
                        </div>
                        <p className="stat-note">For the current filters</p>
                    </div>
                ))}
            </section>

            <section className="card" aria-labelledby="trip_records_title">
                {/*display trip filters, journey records and loading or error feedback*/}
                <h2 id="trip_records_title">Journey records</h2>

                <div className="form-grid">
                    <div className="form-group full-width">
                        <label htmlFor="trip_search">Search trips</label>
                        <input
                            id="trip_search"
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Driver, registration, vehicle, purpose or trip ID"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="trip_fromDate">Started on or after</label>
                        <input
                            id="trip_fromDate"
                            type="date"
                            value={fromDate}
                            onChange={(event) => setFromDate(event.target.value)}
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="trip_untilDate">Started on or before</label>
                        <input
                            id="trip_untilDate"
                            type="date"
                            value={untilDate}
                            onChange={(event) => setUntilDate(event.target.value)}
                        />
                    </div>
                </div>

                <div className="form-actions">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={clearFilters}
                        disabled={!search && !fromDate && !untilDate}
                    >
                        Clear filters
                    </button>
                </div>

                <p className="text-small muted">
                    Dates and times are shown in South African time.
                    Date filters include both selected days.
                </p>

                {error && (
                    <p className="error-message" role="alert">{error}</p>
                )}

                {invalidRange && (
                    <p className="error-message" role="alert">
                        The end of the filter range must be on or after its start.
                    </p>
                )}

                {loading ? (
                    <p className="loading-state" role="status">
                        Loading fleet trips…
                    </p>
                ) : !error && !invalidRange && (
                    <>
                        {visibleTrips.length === 0 ? (
                            <p className="empty-state">
                                {trips.length
                                    ? 'No trips match these filters.'
                                    : 'No journeys have been recorded yet.'}
                            </p>
                        ) : (
                            <div
                                className="table-container"
                                tabIndex={0}
                                role="region"
                                aria-label="Fleet trip records"
                            >
                                <table>
                                    <thead>
                                        <tr>
                                            <th scope="col">Trip</th>
                                            <th scope="col">Driver</th>
                                            <th scope="col">Vehicle</th>
                                            <th scope="col">Purpose</th>
                                            <th scope="col">Actual start</th>
                                            <th scope="col">Actual end</th>
                                            <th scope="col">Opening km</th>
                                            <th scope="col">Closing km</th>
                                            <th scope="col">Distance</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {visibleTrips.map((trip) => {
                                            const distance = tripDistance(trip);

                                            return (
                                                <tr key={trip.tripId}>
                                                    <td>#{trip.tripId}</td>
                                                    <td>{driverName(trip)}</td>
                                                    <td>
                                                        <strong>
                                                            {trip.registrationNumber ||
                                                                `Vehicle ${trip.vehicleId}`}
                                                        </strong>
                                                        <br />
                                                        <span className="muted">
                                                            {[trip.make, trip.model]
                                                                .filter(Boolean)
                                                                .join(' ')}
                                                        </span>
                                                    </td>
                                                    <td>{trip.tripPurpose || '—'}</td>
                                                    <td>{formatDate(trip.startDateTime)}</td>
                                                    <td>{formatDate(trip.endDateTime)}</td>
                                                    <td>{formatNumber(trip.startOdometerReading)}</td>
                                                    <td>{formatNumber(trip.endOdometerReading)}</td>
                                                    <td>
                                                        {distance === null || distance < 0
                                                            ? '—'
                                                            : `${formatNumber(distance)} km`}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        <p className="text-small muted" role="status">
                            Showing {visibleTrips.length} of {trips.length} trips.
                        </p>
                    </>
                )}
            </section>
        </div>
    );
}

export default Trips;