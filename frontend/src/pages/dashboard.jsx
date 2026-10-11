import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {api} from '../services/api';
import Maintenance from "./maintenance";

const emptyData = {
    vehicles: [],
    drivers: [],
    allocations: [],
    trips: [],
    maintenance: []
};

function unwrapList(response) {
    if(Array.isArray(response)) return response;
    if(Array.isArray(response?.data)) return response.data;
    if(Array.isArray(response?.data?.data)) return response.data.data;
    if(Array.isArray(response?.results)) return response.results;
}

function getField(record, ...keys) {
    for(const key of keys) {
        if(record?.[key] !== undefined && record?.[key] !== null) {
            return record[key]
        }
    }

    return undefined;
}

function asDate(value) {
    if(!value) return null;

    if(/^\d{4}-\d{2}-\d{2}$/.test(String(value))) {
        const [year, month, day] = String(value).split('-').map(Number);
        return new Date(year, month - 1, day);
    }

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(value) {
    const date = asDate(value);
    if(!date) return '-';

    return new Intl.DateTimeFormat('en-ZA', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).format(date);
}

function formatDistance(value) {
    const distance = Number(value);
    if(!Number.isFinite(distance)) return '-';

    return `${distance.toLocaleString('en-ZA', {maximumFractionDigits:1 })} km`;
}

function normaliseStatus(value) {
    return String(value ?? '').trim().toUpperCase().replaceAll(' ', '_');
}

function StatusBadge({status}) {
    const normalised = normaliseStatus(status);
    const label = normalised ? normalised.replaceAll('_', ' ') : 'Unknown';

    return(
        <span className={`status-badge status-${normalised.toLowerCase().replaceAll('_', '-')}`}>{label}</span>
    );
}

function StatCard({icon, label, value, note, link}) {
    return(
        <Link to={link} className="stat-card" style={{display: 'block'}}>
            <div className="stat-card-top">
                <span className="stat-label">{label}</span>
                <span className="stat-icon" aria-hidden="true">{icon}</span>
            </div>
            <div className="start-value">{value}</div>
            <p className="stat-note">{note}</p>
        </Link>
    );
}

function SectionHeader({title, link, linkText = 'View all'}) {
    return(
        <div className="card-header">
            <h2>{title}</h2>
            <Link to={link} className="dashboard-view-link">{linkText}</Link>
        </div>
    );
}

function Dashboard() {
    const [data, setData] = useState(emptyData);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [lastUpdated, setLastUpdated] = useState(null);

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError('');

        const endpoints = [
            ['vehicles', '/vehicles'],
            ['drivers', '/drivers'],
            ['allocations', '/allocations'],
            ['trips', '/trips'],
            ['maintenance', '/maintenance'],
        ];

        const results = await Promise.allSettled(endpoints.map(([, endpoint]) => api.get(endpoint)));

        const nextData = {...emptyData};
        const failed = [];

        results.forEach((result, index) => {
            const [key] = endpoints[index];

            if(result.status === 'fulfilled') {
                nextData[key] = unwrapList(result.value)
            }
            else {
                failed.push(key);
                console.error(`Could not load ${key}:`, result.reason);
            }
        });

        setData(nextData);
        setLastUpdated(new Date());

        if(failed.length) {
            setError(`Could not load: ${failed.join(', ')}. Check that the backend is running and the validity of API endpoints.`);
        }

        setLoading(false);
    }, []);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const nextWeek = new Date(today);
    nextWeek.setDate(nextWeek.getDate() + 7);

    const vehicles = data.vehicles;
    const drivers = data.drivers;
    const allocations = data.allocations;
    const trips = data.trips;
    const maintenance = data.maintenance;

    const vehicleStatus = (vehicle) => normaliseStatus(getField(vehicle, 'availabilityStatus'));

    const availableVehicles = vehicles.filter((vehicle) => vehicleStatus(vehicle) === 'Available').length;
    const allocatedVehicles = vehicles.filter((vehicle) => vehicleStatus(vehicle) === 'Allocated').length;
    const vehiclesInMaintenance = vehicles.filter((vehicle) => vehicleStatus(vehicle) === 'Maintenance').length;
    const inactiveVehicles = vehicles.filter((vehicle) => vehicleStatus(vehicle) === 'Inactive').length;

    const activeAllocations = allocations.filter((allocation) => {
        const start = asDate(getField(allocation, 'startDate', 'startDate'));
        const end = asDate(getField(allocation, 'endDate', 'endDate'));

        return start && end && start <= today && end >= today;
    });

    const upcomingMaintenance = maintenance.filter((record) => {
        const status = normaliseStatus(getField(record, 'availabilityStatus'));
        const scheduled = asDate(getField(record, 'scheduledDate', 'scheduledDate'));

        return(
            scheduled && scheduled >= today && scheduled <= nextWeek && !['Completed', 'Cancelled'].includes(status)
        );
    }).sort((a, b) => {
        const first = asDate(getField(a, 'scheduledDate', 'scheduledDate'));
        const second = asDate(getField(b, 'scheduledDate', 'scheduledDate'));
        return first - second;
    });

    const recentTrips = [...trips].sort((a, b) => {
        const first = asDate(getField(a, 'startDateTime', 'startDateTime'));
        const second = asDate(getField(b, 'startDateTime', 'startDateTime'));

        return (second?.getTime() ?? 0) - (first?.getTime() ?? 0);
    }).slice(0, 5);

    const recentVehicles = vehicles.slice(0, 5);

    return(
        <div className="dashboard-page">
            <section className="dashboard-welcome">
                <div>
                    <span className="dashboard-eyebrow">FLEET OVERVIEW</span>
                    <h2>Your fleet, in focus</h2>
                    <p>Track vehicles, drivers, trips and maintenance - all in one place.</p>
                </div>
                <button type="button" 
                className="btn btn-secondary dashboard-refresh"
                onClick={loadDashboard}
                disabled={loading}>
                    {loading ? 'Refreshing...' : '↻ Refresh Data'}
                </button>
            </section>

            {error && (
                <div className="error-message dashboard-message" role="alert">
                    {error}
                </div>
            )}

            {loading && !lastUpdated ? (
                <div className="loading-state">Loading the overview for your fleet...</div>
            ) : (
                <>
                    <section className="stats-grid">
                        <StatCard icon="▣" 
                        label="Total vehicles" 
                        value={vehicles.length} 
                        note={`${availableVehicles} available`} 
                        link="/vehicles"/>

                        <StatCard icon="♙" 
                        label="Registered drivers" 
                        value={drivers.length} 
                        note={`${activeAllocations.length} active allocations`} 
                        link="/drivers"/>

                        <StatCard icon="⇄" 
                        label="Current vehicle allocations" 
                        value={activeAllocations.length} 
                        note={`Active today`} 
                        link="/allocations"/>

                        <StatCard icon="⚙" 
                        label="Upcoming maintenance" 
                        value={upcomingMaintenance.length} 
                        note={`Scheduled in the next 7 days`} 
                        link="/maintenance"/>
                    </section>

                    <section className="dashboard-grid">
                        <div className="card">
                            <SectionHeader title="Fleet status" link="/vehicles"/>

                            <div className="fleet-status-list">
                                {[
                                    {label: 'Available', count: availableVehicles, color: '#159957'},
                                    {label: 'Allocated', count: allocatedVehicles, color: '#2563eb'},
                                    {label: 'Maintenance', count: vehiclesInMaintenance, color: '#d99213'},
                                    {label: 'Inactive', count: inactiveVehicles, color: '#94a3b8'}
                                ].map((item) => {
                                    const percentage = vehicles.length ? (item.count / vehicles.length) * 100 : 0;

                                    return(
                                        <div className="fleet-status-item" key={item.label}>
                                            <div className="fleet-status-label">
                                                <span className="fleet-status-dot" style={{background: item.color}}/>
                                                <span>{item.label}</span>
                                            </div>
                                            <div className="fleet-status-bar">
                                                <div className="fleet-status-fill" 
                                                style={{width : `${percentage}%`, background: item.color}}/>
                                            </div>
                                            <strong>{item.count}</strong>
                                            <span className="fleet-status-percent">{Math.round(percentage)}%</span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="card">
                            <SectionHeader title="Vehicle overview" link="/vehicles"/>

                            {recentVehicles.length === 0 ? (
                                <div className="empty-state">
                                    No vehicle have been added yet.
                                    <p><Link to="/vehicles">Add your first vehicle →</Link></p>
                                </div>
                            ) : (
                                <div className="dashboard-list">
                                    {recentVehicles.map((vehicle) => (
                                        <div className="dashboard-list-item" key={getField(vehicle, 'vehicleId', 'vehicleId')}>
                                            <div className="vehicle-mini-icon">▣</div>
                                            <div className="dashboard-list-main">
                                                <strong>
                                                    {[
                                                        getField(vehicle, 'make'),
                                                        getField(vehicle, 'model')
                                                    ].filter(Boolean).join(' ') || 'Vehicle'}
                                                </strong>
                                                <span>
                                                    {getField(vehicle, 'registrationNumber', 'registrationNumber') || 'No registration'}
                                                </span>
                                            </div>
                                            <StatusBadge status={getField(vehicle, 'availabilityStatus')}/>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </section>

                    <section className="dashboard-grid">
                        <div className="card">
                            <SectionHeader title="Recent trips" link="/trips"/>

                            {recentTrips.length === 0 ? (
                                <div className="=empty-state">No trips have been recorded yet.</div>
                            ) : (
                                <div classsName="table-container">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Start Date</th>
                                                <th>Vehicle</th>
                                                <th>Distance</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {recentTrips.map((trip) => {
                                                const distance = getField(trip, 'distance') ?? 
                                                (Number(getField(trip, 'endOdometer', 'endOdomoter')) - Number(getField(trip, 'startOdometer', 'startOdometer')));

                                                return(
                                                    <tr key={getField(trip, 'tripId', 'tripId')}>
                                                        <td>{formatDate(getField(trip, 'startDateTime', 'startDateTime'))}</td>
                                                        <td>
                                                            {getField(trip, 'registrationNumber', 'registrationNumber') || 
                                                            `Vehicle #${getField(trip, 'vehicleId', 'vehicleId') ?? '-'}`}
                                                        </td>
                                                        <td>{formatDistance(distance)}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <div className="card">
                            <SectionHeader title="Upcoming maintenance" link="/maintenance"/>

                            {upcomingMaintenance.length === 0 ? (
                                <div className="empty-state">
                                    No maintenance is scheduled for the next 7 days.
                                </div>
                            ) : (
                                <div className="table-container">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Vehicle</th>
                                                <th>Scheduled</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {upcomingMaintenance.slice(0, 5).map((record) => (
                                                <tr key={getField(record, 'maintenanceId', 'maintenanceId')}>
                                                    <td>
                                                        {getField(record, 'registrationNumber', 'registrationNumber') || 
                                                        `Vehicle #${getField(record, 'vehicleId', 'vehicleId') ?? '-'}`}
                                                    </td>
                                                    <td>{formatDate(getField(record, 'scheduledDate', 'scheduledDate'))}</td>
                                                    <td><StatusBadge status={getField(record, 'availabilityStatus')}/></td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </section>

                    {lastUpdated && (
                        <p className="dashboard-updated">
                            Last refreshed at {lastUpdated.toLocaleTimeString('en-ZA', {
                                hour: '2-digit',
                                minute: '2-digit'
                            })}
                        </p>
                    )}
                </>
            )}
        </div>
    );
}

export default Dashboard;