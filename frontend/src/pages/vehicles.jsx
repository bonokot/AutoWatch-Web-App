import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import VehicleImageManager from '../components/vehicleImageManager';

const vehicleStatuses = ['Available', 'Allocated', 'Maintenance', 'Inactive'];
const emptyForm = { registrationNumber: '', make: '', model: '', modelYear: new Date().getFullYear(), availabilityStatus: 'Available' };

//provide a shared form for registering and editing vehicles
function VehicleDialog({ vehicle, onClose, onSaved }) {
    const dialogRef = useRef(null);
    const [form, setForm] = useState(vehicle ? {
        registrationNumber: vehicle.registrationNumber, 
        make: vehicle.make, 
        model: vehicle.model,
        modelYear: vehicle.modelYear, 
        availabilityStatus: vehicle.availabilityStatus,
    } : { ...emptyForm });
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    //open the dialog and restore the previous keyboard focus when it closes
    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;

        dialog.showModal();
        return () => { dialog.close(); previousFocus?.focus(); };
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    //validate vehicle details and submit a create or update request
    async function handleSubmit(event) {
        event.preventDefault();
        if (saving) return;
        const modelYear = Number(form.modelYear);

        if (!form.registrationNumber.trim() || !form.make.trim() || !form.model.trim()) {
            setError('Registration number, make, and model are required.'); return;
        }

        if (!Number.isInteger(modelYear) || modelYear < 1900 || modelYear > 2100) {
            setError('Enter a valid model year.'); return;
        }

        // Existing vehicle API fields are mapped at this boundary only.
        const payload = {
            registrationNumber: form.registrationNumber.trim(), make: form.make.trim(), model: form.model.trim(),
            modelYear: modelYear, availabilityStatus: form.availabilityStatus,
        };

        setSaving(true); 
        setError('');

        try {
            if (vehicle) {
                await api.put(`/vehicles/${vehicle.vehicleId}`, payload);
            }
            else {
                await api.post('/vehicles', payload);
            }

            onSaved();
        } catch (requestError) { 
            setError(requestError.message || 'Unable to save this vehicle.'); 
        }
        finally { 
            setSaving(false); 
        }
    }

    return <dialog ref={dialogRef} className="booking_dialog" aria-labelledby="vehicle_dialog_title"
        onCancel={(event) => { event.preventDefault(); if (!saving) onClose(); }}>
        <div className="booking_dialog_heading">
            <div>
                <p className="portal_eyebrow">FLEET MANAGEMENT</p>
                <h2 id="vehicle_dialog_title">{vehicle ? 'Edit vehicle' : 'Add vehicle'}</h2>
            </div>

            <button className="dialog_close" type="button" aria-label="Close vehicle form" onClick={onClose} disabled={saving}>
                ×
            </button>
        </div>

        <form className="booking_form" onSubmit={handleSubmit}>
            <label>
                Registration number
                <input 
                name="registrationNumber" 
                value={form.registrationNumber} 
                onChange={handleChange} 
                required 
                autoFocus 
                disabled={saving}/>
            </label>

            <div className="booking_dates">
                <label>Make
                    <input 
                    name="make" 
                    value={form.make} 
                    onChange={handleChange} 
                    required 
                    disabled={saving}/>
                </label>

                <label>
                    Model
                    <input 
                    name="model" 
                    value={form.model} 
                    onChange={handleChange} 
                    required 
                    disabled={saving}/>
                </label>
            </div>

            <div className="booking_dates">
                <label>
                    Model year
                    <input 
                    type="number" 
                    name="modelYear" 
                    min="1900" 
                    max="2100" 
                    value={form.modelYear} 
                    onChange={handleChange} 
                    required disabled={saving}/>
                </label>

                <label>
                    Vehicle status
                    <select 
                    name="availabilityStatus" 
                    value={form.availabilityStatus} 
                    onChange={handleChange} 
                    disabled={saving}>
                        {vehicleStatuses.map((status) => <option key={status}>{status}</option>)}
                    </select>
                </label>
            </div>

            {error && <p className="portal_message portal_error" role="alert">{error}</p>}

            <div className="booking_actions">
                <button 
                type="button" 
                className="aw_button aw_button_secondary" 
                disabled={saving} 
                onClick={onClose}>
                    Cancel
                </button>

                <button 
                type="submit" 
                className="aw_button" 
                disabled={saving}>
                    {saving ? 'Saving…' : vehicle ? 'Save changes' : 'Add vehicle'}
                </button>
            </div>
        </form>
    </dialog>;
}

function Vehicles() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [dialogState, setDialogState] = useState(null);
    const [reloadCount, setReloadCount] = useState(0);
    const [deletingId, setDeletingId] = useState(null);

    //load vehicles on opening or refresh and ignore responses after leaving the page
    useEffect(() => {
        let active = true;
        setLoading(true); setError('');
        api.get('/vehicles').then((result) => {
            const rows = result?.data ?? result;

            if (!Array.isArray(rows)) {
                throw new Error('The server returned an invalid vehicle list.');
            }

            if (active) setVehicles(rows);
        }).catch((requestError) => { 
            if (active) setError(requestError.message); 
        }).finally(() => { 
            if (active) setLoading(false); 
        });

        return () => { active = false; };
    }, [reloadCount]);

    //confirm vehicle deletion and refresh the list after success
    async function handleDelete(vehicle) {
        if (deletingId !== null || !window.confirm(`Delete vehicle ${vehicle.registrationNumber}? This cannot be undone.`)) return;

        setDeletingId(vehicle.vehicleId); setError('');

        try { 
            await api.delete(`/vehicles/${vehicle.vehicleId}`); 
            setReloadCount((count) => count + 1); 
        }
        catch (requestError) { 
            setError(requestError.message); 
        }
        finally { 
            setDeletingId(null); 
        }
    }

    //filter vehicles by search text and availability status
    const searchText = search.trim().toLowerCase();
    const filteredVehicles = vehicles.filter((vehicle) =>
        `${vehicle.registrationNumber} ${vehicle.make} ${vehicle.model} ${vehicle.modelYear}`.toLowerCase().includes(searchText)
        && (statusFilter === 'All' || vehicle.availabilityStatus === statusFilter));

    return <div className="vehicles-page">
        <div className="page-heading">
            <div>
                <h1>Fleet vehicles</h1>
                <p>Manage your vehicles, registration numbers, and availability.</p>
            </div>

            <button 
            className="aw_button" 
            type="button" 
            onClick={() => setDialogState({ vehicle: null })}>
                + Add vehicle
            </button>
        </div>

        <section className="stats-grid vehicle-stats">
            {[['Total Vehicles', vehicles.length], ['Available', vehicles.filter((vehicle) => vehicle.availabilityStatus === 'Available').length],
                ['Allocated', vehicles.filter((vehicle) => vehicle.availabilityStatus === 'Allocated').length],
                ['In Maintenance', vehicles.filter((vehicle) => vehicle.availabilityStatus === 'Maintenance').length]].map(([label, value]) =>
                <div className="stat-card" key={label}>
                    <div className="stat-label">{label}</div>
                    <div className="stat-value">{value}</div>
                </div>)}
        </section>

        <section className="card vehicle-table-card">
            {/*display vehicle filters, records and management actions*/}
            <div className="vehicle-toolbar">
                <div>
                    <h2>All vehicles</h2>
                    <p>Search and manage your registered fleet vehicles.</p>
                </div>

                <div className="vehicle-filters">
                    <input 
                    className="search-input" 
                    type="search" 
                    aria-label="Search vehicles" 
                    value={search}
                    onChange={(event) => setSearch(event.target.value)} 
                    placeholder="Search registration, make or model" />

                    <select 
                    className="vehicle-status-filter" 
                    aria-label="Filter vehicles by availability status" 
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}>
                        <option value="All">All statuses</option>
                        {vehicleStatuses.map((status) => 
                        <option key={status}>{status}</option>
                        )}
                    </select>
                </div>
            </div>
            {error && <p role="alert" className="portal_message portal_error">{error}</p>}

            <VehicleImageManager />

            {loading ? <p className="loading-state">Loading vehicles…</p>
                : !filteredVehicles.length ? <p className="portal_empty">
                    {vehicles.length ? 'No matching vehicles.' : 'No vehicles registered yet.'}
                    </p>
                : <div className="table-container">
                    <table className="vehicles-table">
                        <thead>
                            <tr>
                                <th>Vehicle</th>
                                <th>Registration Number</th>
                                <th>Model Year</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>{filteredVehicles.map((vehicle) => 
                            <tr key={vehicle.vehicleId}>
                                <td><strong>{vehicle.make} {vehicle.model}</strong></td>
                                <td>{vehicle.registrationNumber}</td>
                                <td>{vehicle.modelYear}</td>
                                <td>
                                    <span className={`status-badge status-${vehicle.availabilityStatus.toLowerCase()}`}>
                                        {vehicle.availabilityStatus}
                                    </span>
                                </td>
                                <td>
                                    <div className="vehicle-actions">
                                        <button className="btn btn-secondary btn-small" type="button" onClick={() => setDialogState({ vehicle })}>
                                            Edit
                                        </button>
                                        <button className="btn btn-delete btn-small" type="button" disabled={deletingId !== null} onClick={() => handleDelete(vehicle)}>
                                            Delete
                                        </button>
                                    </div>
                                </td>
                            </tr>)}
                        </tbody>
                    </table>
                </div>}
            <div className="vehicle-table-footer">
                Showing {filteredVehicles.length} of {vehicles.length} vehicles
            </div>
        </section>

        {dialogState && <VehicleDialog vehicle={dialogState.vehicle} onClose={() => setDialogState(null)} onSaved={() => {
            setDialogState(null); setReloadCount((count) => count + 1);
        }} />}
    </div>;
}

export default Vehicles;