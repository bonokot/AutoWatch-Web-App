import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import '../styles/maintenance.css';

const maintenanceTypes = ['Service', 'Repair', 'Tyre Replacement', 'Brake Service', 'Battery Replacement', 'Other'];
const maintenanceStatuses = ['Scheduled', 'In Progress', 'Completed'];
const moneyFormatter = new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR' });
const numberFormatter = new Intl.NumberFormat('en-ZA', { maximumFractionDigits: 2 });

//prepare maintenance dates using Johannesburg's calendar date
function todayKey() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());

    const getPart = (type) => parts.find((part) => part.type === type).value;

    return `${getPart('year')}-${getPart('month')}-${getPart('day')}`;
}

function dateInput(value) {
    // DATE columns are calendar dates; do not shift them into another timezone.
    return typeof value === 'string' ? value.slice(0, 10) : '';
}

function formateDate(value) {
    const key = dateInput(value);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return '—';

    const date = new Date(`${key}T00:00:00Z`);

    if (!Number.isFinite(date.getTime())) return '—';

    return new Intl.DateTimeFormat('en-ZA', {
        timeZone: 'UTC', dateStyle: 'medium',
    }).format(date);
}

function readList(result, idField, label) {
    const rows = Array.isArray(result) ? result : result?.data;

    if (!Array.isArray(rows) || rows.some((row) => !row || row[idField] == null)) {
        throw new Error(`The server returned an invalid ${label} list.`);
    }

    return rows;
}

function statusClass(status) {
    return status === 'Completed' ? 'maintenanceCompleted'
        : status === 'In Progress' ? 'maintenanceInProgress' : 'maintenanceScheduled';
}

//provide a shared form for scheduling maintenance and updating existing work
function MaintenanceDialog({ record, vehicles, onClose, onSaved }) {
    const dialofRef = useRef(null);
    const submittingRef = useRef(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const [form, setForm] = useState({
        vehicleId: record ? String(record.vehicleId) : '',
        maintenanceType: record?.maintenanceType || 'Service',
        scheduledDate: dateInput(record?.scheduledDate) || todayKey(),
        completedDate: dateInput(record?.completedDate),
        odometerReading: record?.odometerReading ?? '',
        cost: record?.cost ?? '0.00',
        description: record?.description || '',
        maintenanceStatus: record?.maintenanceStatus || 'Scheduled',
    });

    useEffect(() => {
        const dialog = dialofRef.current;
        const previousFocus = document.activeElement;
        dialog.showModal();
        return () => { dialog.close(); previousFocus?.focus(); };
    }, []);

    //update form values and set or clear the completion date when the status changes
    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({
            ...current,
            [name]: value,
            ...(name === 'maintenanceStatus' ? {
                completedDate: value === 'Completed'
                    ? current.completedDate || todayKey() : '',
            } : {}),
        }));
    }

    function closeDialog() {
        if (!submittingRef.current) onClose();
    }

    //validate costs, odometer readings and workflow dates before saving maintenance
    async function handleSubmit(event) {
        event.preventDefault();
        if (submittingRef.current) return;

        const decimalPattern = /^\d{1,8}(?:\.\d{1,2})?$/;
        if (!decimalPattern.test(String(form.odometerReading).trim()) ||
            !decimalPattern.test(String(form.cost).trim())) {
            setError('Enter an odometer reading and cost from 0 to 99999999.99, with up to two decimal places.');
            return;
        }

        if (form.maintenanceStatus === 'Completed' && (
            !form.completedDate || form.completedDate < form.scheduledDate || form.completedDate > todayKey()
        )) {
            setError('The completed date must be between the scheduled date and today.');
            return;
        }
        if (form.maintenanceStatus === 'In Progress' && form.scheduledDate > todayKey()) {
            setError('Work cannot be in progress before its scheduled date.');
            return;
        }

        const payload = {
            vehicleId: Number(form.vehicleId),
            maintenanceType: form.maintenanceType,
            scheduledDate: form.scheduledDate,
            completedDate: form.maintenanceStatus === 'Completed' ? form.completedDate : null,
            odometerReading: String(form.odometerReading).trim(),
            cost: String(form.cost).trim(),
            description: form.description.trim() || null,
            maintenanceStatus: form.maintenanceStatus,
        };

        submittingRef.current = true;
        setSaving(true);
        setError('');

        try {
            if (record) {
                await api.put(`/maintenance/${record.maintenanceId}`, payload);
            }
            else {
                await api.post('/maintenance', payload);
            }
        } catch (requestError) {
            setError(requestError.message || 'Unable to save maintenance.');
            submittingRef.current = false;
            setSaving(false);
            return;
        }

        onSaved(record ? 'Maintenance record updated.' : 'Maintenance scheduled.');
    }

    const vehicleExists = vehicles.some((vehicle) => Number(vehicle.vehicleId) === Number(form.vehicleId));

    return (
    <dialog ref={dialofRef} className="maintenance_dialog" aria-labelledby="maintenance_dialog_title"
        onCancel={(event) => { event.preventDefault(); closeDialog(); }}>
        <div className="maintenance_dialog_heading">
            <div>
                <h2 id="maintenance_dialog_title">{record ? 'Update maintenance' : 'Schedule maintenance'}</h2>
                <p>{record ? 'Record work progress, completion and costs.' : 'Plan work for a vehicle in your fleet.'}</p>
            </div>

            <button type="button" className="maintenance_close" aria-label="Close maintenance form" disabled={saving} onClick={closeDialog}>
                ×
            </button>
        </div>

        <form onSubmit={handleSubmit}>
            <fieldset disabled={saving} className="maintenance_fieldset">
                <div className="form-grid">
                    <div className="form-group full-width">
                        <label htmlFor="maintenance_vehicle">Vehicle</label>
                        <select id="maintenance_vehicle" name="vehicleId" value={form.vehicleId} onChange={handleChange} required disabled={Boolean(record)}>
                            <option value="">Select a vehicle</option>
                            {record && !vehicleExists && 
                            <option value={form.vehicleId}>{record.registrationNumber || `Vehicle ${record.vehicleId}`}</option>}
                            {vehicles.map((vehicle) => 
                            <option key={vehicle.vehicleId} value={vehicle.vehicleId}>
                                {vehicle.registrationNumber} — {vehicle.make} {vehicle.model}
                            </option>)}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="maintenanceType">Maintenance type</label>
                        <select id="maintenanceType" name="maintenanceType" value={form.maintenanceType} onChange={handleChange}>
                            {maintenanceTypes.map((type) => 
                            <option key={type}>{type}</option>)}
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="maintenancescheduledDate">Scheduled date</label>
                        <input id="maintenancescheduledDate" type="date" name="scheduledDate" required value={form.scheduledDate} onChange={handleChange} />
                    </div>

                    <div className="form-group">
                        <label htmlFor="maintenance_odometer">Odometer reading (km)</label>
                        <input id="maintenance_odometer" type="number" name="odometerReading" min="0" max="99999999.99" step="0.01" required value={form.odometerReading} onChange={handleChange} />
                    </div>

                    <div className="form-group">
                        <label htmlFor="maintenance_cost">Cost (R)</label>
                        <input id="maintenance_cost" type="number" name="cost" min="0" max="99999999.99" step="0.01" required value={form.cost} onChange={handleChange} />
                    </div>

                    {record && 
                    <div className="form-group">
                        <label htmlFor="maintenanceStatus">Status</label>
                        <select id="maintenanceStatus" name="maintenanceStatus" value={form.maintenanceStatus} onChange={handleChange}>
                            {maintenanceStatuses.filter((status) => record.maintenanceStatus !== 'In Progress' || status !== 'Scheduled')
                                .map((status) => 
                                <option key={status}>{status}</option>)}
                        </select>
                    </div>}

                    {form.maintenanceStatus === 'Completed' && 
                    <div className="form-group">
                        <label htmlFor="maintenancecompletedDate">Completed date</label>
                        <input id="maintenancecompletedDate" name="completedDate" type="date" required min={form.scheduledDate} max={todayKey()} value={form.completedDate} onChange={handleChange} />
                    </div>}

                    <div className="form-group full-width">
                        <label htmlFor="maintenance_description">Description (optional)</label>
                        <textarea id="maintenance_description" name="description" maxLength={255} rows={3} value={form.description} onChange={handleChange} />
                    </div>
                </div>

                {error && <p className="error-message" role="alert">{error}</p>}

                <div className="form-actions">
                    <button type="button" className="btn btn-secondary" onClick={closeDialog}>Cancel</button>
                    <button type="submit" className="btn btn-primary">{saving ? 'Saving…' : record ? 'Save changes' : 'Schedule maintenance'}</button>
                </div>
            </fieldset>
        </form>
    </dialog>
    );
}

function Maintenance() {
    const [records, setRecords] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const [typeFilter, setTypeFilter] = useState('ALL');
    const [vehicleFilter, setVehicleFilter] = useState('ALL');
    const [reloadCount, setReloadCount] = useState(0);
    const [dialogState, setDialogState] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const deletingRef = useRef(false);

    //load maintenance records and vehicle options together whenever the page opens or refreshes
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        Promise.all([api.get('/maintenance'), api.get('/vehicles')])
            .then(([maintenanceResult, vehicleResult]) => {
                const maintenanceRows = readList(maintenanceResult, 'maintenanceId', 'maintenance');
                const vehicleRows = readList(vehicleResult, 'vehicleId', 'vehicle');
                if (active) { setRecords(maintenanceRows); setVehicles(vehicleRows); }
            })
            .catch((requestError) => {
                if (active) {
                    setError(requestError.message || 'Unable to load maintenance.');
                    setRecords([]);
                    setVehicles([]);
                }
            })
            .finally(() => { 
                if (active) setLoading(false); 
            });
            
        return () => { active = false; };
    }, [reloadCount]);

    //confirm deletion of scheduled maintenance and refresh the records after success
    async function deleteRecord(record) {
        if (deletingRef.current) return;
        if (!window.confirm(`Delete scheduled ${record.maintenanceType.toLowerCase()} for ${record.registrationNumber}?`)) return;
        deletingRef.current = true;
        setDeletingId(record.maintenanceId);
        setError('');
        setMessage('');

        try {
            await api.delete(`/maintenance/${record.maintenanceId}`);
            setMessage('Scheduled maintenance deleted.');
            setReloadCount((count) => count + 1);
        } 
        catch (requestError) { 
            setError(requestError.message || 'Unable to delete maintenance.'); 
        }
        finally { 
            deletingRef.current = false; setDeletingId(null); 
        }
    }

    //filter maintenance records and calculate matching status totals and completed costs
    const searchText = search.trim().toLowerCase();
    const visibleRecords = records.filter((record) =>
        [record.registrationNumber, record.make, record.model, record.maintenanceType, record.description]
            .filter(Boolean).join(' ').toLowerCase().includes(searchText) &&
        (statusFilter === 'ALL' || record.maintenanceStatus === statusFilter) &&
        (typeFilter === 'ALL' || record.maintenanceType === typeFilter) &&
        (vehicleFilter === 'ALL' || String(record.vehicleId) === vehicleFilter));

    const completedCost = visibleRecords.filter((record) => record.maintenanceStatus === 'Completed')
        .reduce((total, record) => total + Math.round(Number(record.cost) * 100), 0) / 100;

    const statistics = [
        ['Scheduled', visibleRecords.filter((record) => record.maintenanceStatus === 'Scheduled').length],
        ['In progress', visibleRecords.filter((record) => record.maintenanceStatus === 'In Progress').length],
        ['Completed', visibleRecords.filter((record) => record.maintenanceStatus === 'Completed').length],
        ['Completed work cost', moneyFormatter.format(completedCost)],
    ];

    const busy = loading || deletingId !== null;

    return <div className="maintenance_page">
        <div className="page-heading">
            <div>
                <h1>Vehicle maintenance</h1>
                <p>Schedule work and track maintenance history across the fleet.</p>
            </div>

            <div className="maintenance_actions">
                <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => setReloadCount((count) => count + 1)}>
                    Refresh
                </button>

                <button type="button" className="btn btn-primary" disabled={busy || Boolean(error) || !vehicles.length}
                    onClick={() => { setMessage(''); setDialogState({ record: null }); }}>
                    + Schedule maintenance
                </button>
            </div>
        </div>

        <section className="stats-grid" aria-label="Matching maintenance totals">
            {statistics.map(([label, value]) => 
            <div className="stat-card" key={label}>
                <p className="stat-label">{label}</p>
                <div className="stat-value">{loading || error ? '—' : value}</div>
                <p className="stat-note">For the current filters</p>
            </div>)}
        </section>

        <section className="card" aria-labelledby="maintenance_records_title">
            {/*display maintenance filters, records and actions permitted by each job's status*/}
            <h2 id="maintenance_records_title">Maintenance records</h2>
            <div className="maintenance_filters">
                <div className="form-group">
                    <label htmlFor="maintenance_search">Search</label>
                    <input id="maintenance_search" type="search" value={search}
                    placeholder="Vehicle, type or description" onChange={(event) => setSearch(event.target.value)} />
                </div>

                <div className="form-group">
                    <label htmlFor="maintenance_vehicleFilter">Vehicle</label>
                    <select id="maintenance_vehicleFilter" value={vehicleFilter}
                    onChange={(event) => setVehicleFilter(event.target.value)}>
                        <option value="ALL">All vehicles</option>
                        {vehicles.map((vehicle) => <option key={vehicle.vehicleId} value={vehicle.vehicleId}>{vehicle.registrationNumber}</option>)}
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="maintenancetypeFilter">Type</label>
                    <select id="maintenancetypeFilter" value={typeFilter}
                    onChange={(event) => setTypeFilter(event.target.value)}>
                        <option value="ALL">All types</option>
                        {maintenanceTypes.map((type) => 
                        <option key={type}>{type}</option>)}
                    </select>
                </div>

                <div className="form-group">
                    <label htmlFor="maintenancestatusFilter">Status</label>
                    <select id="maintenancestatusFilter" value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}>
                        <option value="ALL">All statuses</option>
                        {maintenanceStatuses.map((status) => 
                        <option key={status}>{status}</option>)}
                    </select>
                </div>
            </div>

            {message && <p className="success-message" role="status">{message}</p>}
            {error && <p className="error-message" role="alert">{error}</p>}
            {loading ? <p className="loading-state" role="status">Loading maintenance…</p>
                : !error && (visibleRecords.length === 0 ? <p className="empty-state">{records.length ? 'No records match these filters.' : 'No maintenance has been recorded yet.'}</p>
                    : 
                    <div className="table-container" tabIndex={0} role="region" aria-label="Vehicle maintenance records">
                        <table>
                            <thead>
                                <tr>
                                    <th scope="col">Vehicle</th>
                                    <th scope="col">Work</th>
                                    <th scope="col">Scheduled</th>
                                    <th scope="col">Completed</th>
                                    <th scope="col">Odometer</th>
                                    <th scope="col">Cost</th>
                                    <th scope="col">Status</th>
                                    <th scope="col">Actions</th>
                                </tr>
                            </thead>
                            <tbody>{visibleRecords.map((record) => 
                                <tr key={record.maintenanceId}>
                                    <td><strong>{record.registrationNumber}</strong><br /><span className="muted">{record.make} {record.model}</span></td>
                                    <td className="maintenance_description"><strong>{record.maintenanceType}</strong>{record.description && <p>{record.description}</p>}</td>
                                    <td>{formateDate(record.scheduledDate)}</td><td>{formateDate(record.completedDate)}</td>
                                    <td>{numberFormatter.format(Number(record.odometerReading))} km</td>
                                    <td>{moneyFormatter.format(Number(record.cost))}</td>
                                    <td>
                                        <span className={`maintenance_badge ${statusClass(record.maintenanceStatus)}`}>{record.maintenanceStatus}</span>
                                        {record.maintenanceStatus === 'Scheduled' && dateInput(record.scheduledDate) < todayKey() && <small className="maintenance_overdue">Overdue</small>}
                                    </td>
                                    <td>
                                        {record.maintenanceStatus === 'Completed' ? <span className="muted">Recorded</span> : 
                                        <div className="maintenance_actions">
                                            <button type="button" className="btn btn-secondary" disabled={busy} aria-label={`Update maintenance ${record.maintenanceId}`}
                                            onClick={() => { setMessage(''); setDialogState({ record }); }}>
                                                Update
                                            </button>

                                            {record.maintenanceStatus === 'Scheduled' && 
                                            <button type="button" className="btn btn-secondary" disabled={busy}
                                            aria-label={`Delete scheduled maintenance ${record.maintenanceId}`} onClick={() => deleteRecord(record)}>
                                                {deletingId === record.maintenanceId ? 'Deleting…' : 'Delete'}
                                            </button>}
                                        </div>}</td>
                                </tr>)}
                            </tbody>
                        </table>
                    </div>)}

            {!loading && !error && <p className="text-small muted maintenance_count" role="status">Showing {visibleRecords.length} of {records.length} records.</p>}
        </section>
        {dialogState && <MaintenanceDialog record={dialogState.record} vehicles={vehicles} onClose={() => setDialogState(null)}
            onSaved={(successMessage) => { setDialogState(null); setMessage(successMessage); setReloadCount((count) => count + 1); }} />}
    </div>;
}

export default Maintenance;