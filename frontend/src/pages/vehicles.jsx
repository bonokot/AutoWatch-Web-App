import {useEffect, useCallback, useSate, useMemo, useState} from 'react';
import {api} from '../services/api';

const emptyForm = {
    registrationNumber: '',
    make: '',
    model: '',
    modelYear: new Date().getFullYear(),
    availabilityStatus: 'Available'
};

const validStatuses = [
    'Available',
    'Assigned',
    'Maintenance',
    'Inactive'
];

function unwrapList(response) {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.results)) return response.results;
    return [];
}

function getField(vehicle, ...keys) {
    for (const key of keys) {
        if(vehicle?.[key] !== undefined && vehicle?.[key] !== null) {
            return vehicle[key];
        }
    }

    return undefined;
}

function StatusBadge({status}) {
    const normalised = String(status || 'Unknown').toUpperCase().replaceAll('_', '-');

    return(
        <span className={`status-badge status-${normalised.toLowerCase().replaceAll(' ', '_')}`}>
            {normalised.replaceAll('_', ' ')}
        </span>
    );
}

function Vehicles() {
    const [vehicles, setVehicles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [formError, setFormError] = useState('');

    const loadVehicles = useCallback(async () => {
        setLoading(true);
        setError('');

        try {
            const response = await api.get('/vehicles');
            setVehicles(unwrapList(response));
        }
        catch(error) {
            setError(error.message || 'Could not load vehicles.');
        }
        finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadVehicles();
    }, [loadVehicles]);

    const filteredVehicles = useMemo(() => {
        const query = String(search ?? '').trim().toLowerCase();

        return vehicles.filter((vehicle) => {
            const registrationNum = String(getField(vehicle, 'registrationNumber', 'registrationNumber') || '').toLowerCase();
            const make = String(getField(vehicle, 'make') || '').toLowerCase();
            const model = String(getField(vehicle, 'model') || '').toLowerCase();
            const modelYear = String(getField(vehicle, 'modelYear') || '');
            const availabilityStatus = String(getField(vehicle, 'availabilityStatus') || '');

            const matchesSearch = !query || registrationNum.includes(query) | make.includes(query) || model.includes(query) || modelYear.includes(query);

            const matchesStatus = statusFilter === 'All' || availabilityStatus == statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [vehicles, search, statusFilter]);

    function openCreateModal() {
        setEditingVehicle(null);
        setForm({...emptyForm});
        setFormError('');
        setModalOpen(true);
    }

    function openEditModal(vehicle) {
        setEditingVehicle(vehicle);

        setForm({
            registrationNumber: getField(vehicle, 'registartionNumber', 'registrationNumber') || '',
            make: getField(vehicle, 'make') || '',
            modelYear: getField(vehicle, 'modelYear') || new Date().getFullYear(),
            availabilityStatus: getField(vehicle, 'availabilityStatus') || 'Available'
        });

        setFormError('');
        setModalOpen(true);
    }

    function closeModal() {
        if(saving) return;
        setModalOpen(false);
        setEditingVehicle(null);
        setFormError('');
    }

    function handleChange(event) {
        const {name, value} = event.target;

        setForm((current) => ({
            ...current,
            [name]: value
        }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setFormError('');

        const registrationNumber = form.registrationNumber.trim();
        const make = form.make.trim();
        const model = form.model.trim();
        const modelYear = Number(form.modelYear);

        if(!registrationNumber || !make || !model || !form.modelYear) {
            setFormError('Please make sure all required fields are completed.');
            return;
        }

        if(!Number.isInteger(modelYear) || modelYear < 1900 || modelYear > 2100) {
            setFormError('Please provide a valid vehicle year.');
            return;
        }

        const payload = {
            registrationNumber, make, model, modelYear, availabilityStatus: form.availabilityStatus
        };

        setSaving(true);

        try {
            if(editingVehicle) {
                const vehicleId = getField(editingVehicle, 'vehicleId', 'id');

                await api.put(`/vehicles/${vehicleId}`, payload);
            }
            else{
                await api.post('/vehicles', payload);
            }

            setModalOpen(false);
            setEditingVehicle(null);
            await loadVehicles();
        }
        catch(error) {
            setFormError(error.message || 'The vehicle could not be saved.');
        }
        finally {
            setSaving(false);
        }
    }

    async function handleDelete(vehicle) {
        const registrationNumber = getField('registrationNumber') || 'this vehicle';

        const confirmed = window.confirm(`Are you sure you want to delete ${registrationNumber} from the system? 
            This action cannot be undone.`);
        
        if(!confirmed) return;

        const vehicleId = getField(vehicle, 'vehicleId', 'id');

        try {
            setError('');
            await api.delete(`/vehicles/${vehicleId}`);
            await loadVehicles();
        }
        catch(error) {
            setError(error.message || 
                'Unable to delete this vehicle as it may be referenced in trips, vehicle allocations, or maintenace records.');
        }
    }

    const counts = {
        totalVehicles: vehicles.length,
        availableVehicles: vehicles.filter((vehicle) => getField(vehicle, 'availabilityStatus') === 'Available').length,
        allocatedVehicles: vehicles.filter((vehicle) => getField(vehicle, 'availabilityStatus') === 'Allocated').length,
        maintenance: vehicles.filter((vehicle) => getField(vehicle, 'availabilityStatus') === 'Maintenance').length
    };

    return(
        <div className="vehicles-page">
            <div className='page-heading'>
                <div>
                    <h1>Fleet vehicles</h1>
                    <p>Manage your vehicles, registration numbers, and availability.</p>
                </div>

                <button type='button' className='btn btn-primary' onClick={openCreateModal}>
                    <span aria-hidden='true'>+</span> Add vehicle
                </button>
            </div>

            <section className='stats-grid vehicle-stats'>
                <div className='stat-card'>
                    <div className='stat-label'>Total Vehicles</div>
                    <div className='stat-value'>{counts.totalVehicles}</div>
                    <p className='stat-note'>Registered in your fleet</p>
                </div>

                <div className='stat-card'>
                    <div className='stat-label'>Available</div>
                    <div className='stat-value'>{counts.availableVehicles}</div>
                    <p className='stat-note'>Ready for allocation</p>
                </div>

                <div className='stat-card'>
                    <div className='stat-label'>Allocated</div>
                    <div className='stat-value'>{counts.allocatedVehicles}</div>
                    <p className='stat-note'>Allocated for driver use</p>
                </div>

                <div className='stat-card'>
                    <div className='stat-label'>In Maintenance</div>
                    <div className='stat-value'>{counts.maintenance}</div>
                    <p className='stat-note'>Gone for maintenance</p>
                </div>
            </section>

            <section className='card vehicle-table-card'>
                <div className='vehicle-toolbar'>
                    <div>
                        <h2>All vehicles</h2>
                        <p>Search and manage your registered fleet vehicles.</p>
                    </div>

                    <div className='vehicle-filters'>
                        <input 
                        className='search-input' 
                        type='search' 
                        aria-label='Search vehicles'
                        placeholder='Search vehicle registration, make, or model...' 
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}/>

                        <select
                        className='vehicle-status-filter' 
                        value={statusFilter} 
                        onChange={(event) => setStatusFilter(event.target.value)} 
                        aria-label='Filter vehicles by availability status'>
                            <option value="All">All statuses</option>
                            {validStatuses.map((status) => (
                                <option key={status} value={status}>
                                    {status.replaceAll('_', ' ')}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {error && (
                    <div className='error-message vehilce-message' role='alert'>
                        {error}
                        <button 
                        type='button'
                        className='vehicle-dismiss-error'
                        onClick={() => setError('')}
                        aria-label='Dismiss error'>
                            ×
                        </button>
                    </div>
                )}

                {loading ? (
                    <div className='loading-state'>Loading vehicles...</div>
                ) : filteredVehicles.length === 0 ? (
                    <div className='empty-state'>
                        <div className='vehicle-empty-icon'>▣</div>
                        <h3>
                            {vehicles.length === 0 ? 'No vehicles registered yet' : 'No matching vehicles'}
                        </h3>
                        <p>
                            {vehicles.length === 0 ? 'Add your first vehicle to start building your fleet.' :
                            'Try changing your search or status criteria.'}
                        </p>

                        {vehicles.length === 0 && (
                            <button
                            type='button'
                            className='btn btn-primary'
                            onClick={openCreateModal}>
                                Add your first vehicle
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className='table-container'>
                            <table className='vehicles-table'>
                                <thead>
                                    <tr>
                                        <th>Vehicle</th>
                                        <th>Registration Number</th>
                                        <th>Model Year</th>
                                        <th>Status</th>
                                        <th className='actions-heading'>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredVehicles.map((vehicle) => {
                                        const vehicleId = getField(vehicle, 'vehicleId', 'id');

                                        return (
                                            <tr key={vehicleId}>
                                                <td>
                                                    <div className='vehicle-identity'>
                                                        <div className='vehicle-thumbnail'>
                                                            <span aria-hidden='true'>▣</span>
                                                        </div>
                                                        <div>
                                                            <strong>
                                                                {getField(vehicle, 'make')} {getField(vehicle, 'model')}
                                                            </strong>
                                                            <span>Fleet vehicle</span>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td>
                                                    <span className='registration-number'>
                                                        {getField(vehicle, 'registrationNumber')}
                                                    </span>
                                                </td>

                                                <td>
                                                    {getField(vehicle, 'modelYear')}
                                                </td>

                                                <td>
                                                    <StatusBadge status={getField(vehicle, 'availabilityStatus')}/>
                                                </td>

                                                <td>
                                                    <div className='vehicle-actions'>
                                                        <button
                                                        type='button'
                                                        className='btn btn-secondary btn-small'
                                                        onClick={() => openEditModal(vehicle)}>
                                                            Edit
                                                        </button>

                                                        <button
                                                        type='button'
                                                        className='btn btn-delete btn-small'
                                                        onClick={() => handleDelete(vehicle)}>
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <div className='vehicle-table-footer'>
                            Showing {filteredVehicles.length} of {vehicles.length} vehicles
                        </div>
                    </>
                )}
            </section>

            {modalOpen && (
                <div className='modal-overlay' onMouseDown={(event) => {
                    if(event.target === event.currentTarget) closeModal();
                }}>
                    <section
                    className='vehicle-modal'
                    aria-modal='true'
                    aria-labelledby='vehicle-modal-title'
                    role='dialog'>
                        <div className='vehicle-modal-header'>
                            <div>
                                <span className='dashboard-eyebrow'>FLEET MANAGEMENT</span>
                                <h2 id='vehicle=-modal-title'>
                                    {editingVehicle ? 'Edit vehicle' : 'Add vehicle'}
                                </h2>
                                <p>
                                    {editingVehicle ? 'Update this vehicle\'s details.' :
                                    'Enter the details of the vehicle you want to register.'}
                                </p>
                            </div>

                            <button
                            type='button'
                            aria-label='Close dialog'
                            className='modal-close'
                            onClick={closeModal}
                            disabled={saving}>
                                ×
                            </button>
                        </div>

                        <form onSubmit={handleSubmit}>
                            <div className='form-grid'>
                                <div className='form-group'>
                                    <label htmlFor="registrationNumber">
                                        Registration number *
                                    </label>
                                    <input 
                                    id='registrationNumber'
                                    name='registrationNumber'
                                    value={form.registrationNumber}
                                    onChange={handleChange}
                                    placeholder='e.g. AB 12 CD GP'
                                    required/>
                                </div>

                                <div className='form-group'>
                                    <label htmlFor="modelYear">
                                        Model Year *
                                    </label>
                                    <input 
                                    id='modelYear'
                                    name='modelYear'
                                    type='number'
                                    min='1900'
                                    max='2100'
                                    value={form.modelYear}
                                    onChange={handleChange}
                                    required/>
                                </div>

                                <div className='form-group'>
                                    <label htmlFor="make">
                                        Make *
                                    </label>
                                    <input 
                                    id='make'
                                    name='make'
                                    value={form.make}
                                    onChange={handleChange}
                                    placeholder='e.g. BMW'
                                    required/>
                                </div>

                                <div className='form-group'>
                                    <label htmlFor="model">
                                        Model *
                                    </label>
                                    <input 
                                    id='model'
                                    name='model'
                                    value={form.model}
                                    onChange={handleChange}
                                    placeholder='e.g. 3 Series'
                                    required/>
                                </div>

                                <div className='form-group'>
                                    <label htmlFor="availabilityStatus">
                                        Vehicle status *
                                    </label>
                                    <select
                                    id='availabilityStatus'
                                    name='availabilityStatus'
                                    value={form.availabilityStatus}
                                    onChange={handleChange}
                                    required>
                                        {validStatuses.map((status) => (
                                            <option key={status} value={status}>
                                                {status.replaceAll('_', ' ')}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {formError && (
                                <div className='error-message vehicle-form-error' role='alert'>
                                    {formError}

                                </div>
                            )}

                            <div className='form-actions'>
                                <button
                                type='button'
                                className='btn btn-secondary'
                                onClick={closeModal}
                                disabled={saving}>
                                    Cancel
                                </button>

                                <button
                                type='submit'
                                className='btn btn-primary'
                                disabled={saving}>
                                    {saving ? 'Saving...' : editingVehicle ? 'Save changes' : 'Add vehicle'}
                                </button>
                            </div>
                        </form>
                    </section>
                </div>
            )}
        </div>
    );
}

export default Vehicles;