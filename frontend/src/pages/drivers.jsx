import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import '../styles/drivers.css';

//prepare dates and calculate licence validity using Johannesburg's calendar date
function companyToday() {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(new Date());

    const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));

    return `${values.year}-${values.month}-${values.day}`;
}

function dateInputValue(value) {
    if (!value) return '';

    const text = String(value);

    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) return '';

    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit',
    }).formatToParts(date);
    
    const values = Object.fromEntries(parts.map(({ type, value: part_value }) => [type, part_value]));

    return `${values.year}-${values.month}-${values.day}`;
}

function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

    const date = new Date(`${value}T00:00:00Z`);

    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function licenceStatus(expiry, today) {
    if (!validDate(expiry)) return 'unknown';

    const days = Math.round((Date.parse(`${expiry}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);

    if (days < 0) return 'expired';

    return days <= 30 ? 'expiring' : 'valid';
}

function formatDate(value) {
    return validDate(value) ? new Intl.DateTimeFormat('en-ZA', {
        day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Africa/Johannesburg',
    }).format(new Date(`${value}T12:00:00Z`)) : 'Not recorded';
}

//validate the driver's ID and prepare account details for display and editing
function normaliseDriver(row) {
    // Read the existing camelCase API contract; local fields use snake_case.
    const userId = Number(row.userId);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        throw new Error('A driver record is missing a valid userId. Check the /drivers response.');
    }

    return {
        userId, firstName: row.firstName || '', lastName: row.lastName || '', email: row.email || '',
        phoneNumber: row.phoneNumber || '', licenceNumber: row.licenceNumber || '',
        licenceType: row.licenceType || '', licenceExpiry: dateInputValue(row.licenceExpiry),
    };
}

function errorMessage(error) {
    return error.data?.message || error.response?.data?.message || error.message || 'Unable to complete the request.';
}

const licenceStatusLabels = { valid: 'Valid', expiring: 'Expires within 30 days', expired: 'Expired', unknown: 'Not recorded' };

//provide a shared dialog for driver registration and profile updates
function DriverDialog({ driver, onClose, onSaved }) {
    const dialogRef = useRef(null);
    const submittingRef = useRef(false);

    const [form, setForm] = useState({
        firstName: driver?.firstName || '', lastName: driver?.lastName || '', email: driver?.email || '',
        password: '', phoneNumber: driver?.phoneNumber || '', licenceNumber: driver?.licenceNumber || '',
        licenceType: driver?.licenceType || '', licenceExpiry: driver?.licenceExpiry || '',
    });

    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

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

    //validate contact and licence details, prevent duplicate submissions and save the driver
    async function handleSubmit(event) {
        event.preventDefault();

        if (submittingRef.current) return;

        if (![form.firstName, form.lastName, form.email, form.licenceNumber, form.licenceType].every((value) => value.trim())) {
            setError('Complete all required fields.'); return;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
            setError('Enter a valid email address.'); return;
        }

        if (!validDate(form.licenceExpiry)) { 
            setError('Enter a valid licence expiry date.'); return; 
        }

        if (!driver && form.password.length < 8) { 
            setError('The initial password must contain at least 8 characters.'); return; 
        }

        const payload = {
            firstName: form.firstName.trim(), lastName: form.lastName.trim(), email: form.email.trim(),
            phoneNumber: form.phoneNumber.trim() || null, licenceNumber: form.licenceNumber.trim(),
            licenceType: form.licenceType.trim(), licenceExpiry: form.licenceExpiry,
        };

        if (!driver) payload.password = form.password;

        submittingRef.current = true;
        setSaving(true); setError('');

        try {
            if (driver)  {
                await api.put(`/drivers/${driver.userId}`, payload);
            }
            else {
                await api.post('/drivers', payload);
            }

            onSaved(driver ? 'Driver details updated.' : 'Driver registered. They can now sign in with their email and initial password.');
        } 
        catch (requestError) { 
            setError(errorMessage(requestError)); 
        }
        finally { 
            submittingRef.current = false; setSaving(false); 
        }
    }

    return (
    <dialog ref={dialogRef} className="drivers_modal" aria-labelledby="driver_dialog_title"
        onCancel={(event) => { event.preventDefault(); if (!submittingRef.current) onClose(); }}>
        <div className="drivers_modal_heading">
            <div>
                <p className="drivers_eyebrow">EMPLOYEE DIRECTORY</p>
                <h2 id="driver_dialog_title">{driver ? 'Edit driver' : 'Register driver'}</h2>
                <p>{driver ? 'Update contact and licence details.' : 'Create an employee account and driver record.'}</p>
            </div>

            <button type="button" className="drivers_close" aria-label="Close driver form" onClick={onClose} disabled={saving}>
                ×
            </button>
        </div>

        <form className="drivers_form" onSubmit={handleSubmit}>
            <fieldset disabled={saving}>
                <legend>Account details</legend>

                <div className="drivers_form_grid">
                    <label>
                        First name *
                        <input name="firstName" autoComplete="given-name" value={form.firstName} onChange={handleChange} required autoFocus />
                    </label>
                    <label>
                        Last name *
                        <input name="lastName" autoComplete="family-name" value={form.lastName} onChange={handleChange} required />
                    </label>
                    <label>
                        Email address *
                        <input name="email" type="email" autoComplete="off" value={form.email} onChange={handleChange} required />
                    </label>
                    <label>
                        Phone number
                        <input name="phoneNumber" type="tel" autoComplete="tel" value={form.phoneNumber} onChange={handleChange} placeholder="e.g. 082 123 4567" />
                    </label>
                </div>

                {!driver && <div className="drivers_password_field">
                    <label htmlFor="driver_initial_password">Initial password *</label>

                    <div>
                        <input id="driver_initial_password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password"
                        value={form.password} onChange={handleChange} minLength={8} required aria-describedby="driver_password_note" />

                        <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide initial password' : 'Show initial password'}>
                            {showPassword ? 'Hide' : 'Show'}
                        </button>
                    </div>

                    <p id="driver_password_note">At least 8 characters. Share it with the employee so they can sign in.</p></div>}
            </fieldset>

            <fieldset disabled={saving}>
                <legend>Driving licence</legend>

                <div className="drivers_form_grid">
                    <label>
                        Licence number *
                        <input name="licenceNumber" value={form.licenceNumber} onChange={handleChange} required />
                    </label>
                    <label>
                        Licence type *
                        <input name="licenceType" value={form.licenceType} onChange={handleChange} required placeholder="e.g. B" />
                    </label>
                    <label>
                        Licence expiry *
                        <input name="licenceExpiry" type="date" value={form.licenceExpiry} onChange={handleChange} required />
                    </label>
                </div>
            </fieldset>

            {error && <p className="drivers_notice drivers_error" role="alert">{error}</p>}

            <div className="drivers_form_actions">
                <button type="button" className="drivers_button drivers_secondary" onClick={onClose} disabled={saving}>
                    Cancel
                </button>

                <button type="submit" className="drivers_button" disabled={saving}>
                    {saving ? 'Saving…' : driver ? 'Save changes' : 'Register driver'}
                </button>
            </div>
        </form>
    </dialog>
    );
}

function Drivers() {
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [search, setSearch] = useState('');
    const [licenceFilter, setLicenceFilter] = useState('all');
    const [dialogState, setDialogState] = useState(null);
    const [reloadCount, setReloadCount] = useState(0);

    //load and validate the driver list whenever the page opens or refreshes
    useEffect(() => {
        let active = true;
        setLoading(true); setError('');

        api.get('/drivers').then((result) => {
            const rows = Array.isArray(result) ? result : result?.data;

            if (!Array.isArray(rows)) {
                throw new Error('The server returned an invalid driver list.');
            }

            const nextDrivers = rows.map(normaliseDriver);

            if (new Set(nextDrivers.map((driver) => driver.userId)).size !== nextDrivers.length) {
                throw new Error('The server returned duplicate driver IDs. Check the /drivers query.');
            }

            if (active) setDrivers(nextDrivers);
        }).catch((requestError) => { 
            if (active) setError(errorMessage(requestError)); 
            })
            .finally(() => { 
                if (active) setLoading(false); 
            });
            
        return () => { active = false; };
    }, [reloadCount]);

    //apply search and licence filters and calculate driver summary totals
    const today = companyToday();
    const searchText = search.trim().toLowerCase();

    const visibleDrivers = drivers.filter((driver) => {
        const match = `${driver.firstName} ${driver.lastName} ${driver.email} ${driver.licenceNumber}`.toLowerCase().includes(searchText);
        const status = licenceStatus(driver.licenceExpiry, today);
        return match && (licenceFilter === 'all' || (licenceFilter === 'valid' ? ['valid', 'expiring'].includes(status) : status === licenceFilter));
    });

    const counts = {
        total: drivers.length,
        valid: drivers.filter((driver) => ['valid', 'expiring'].includes(licenceStatus(driver.licenceExpiry, today))).length,
        expiring: drivers.filter((driver) => licenceStatus(driver.licenceExpiry, today) === 'expiring').length,
        expired: drivers.filter((driver) => licenceStatus(driver.licenceExpiry, today) === 'expired').length,
    };

    return (
    <div className="drivers_page">
        <div className="drivers_page_heading">
            <div>
                <p className="drivers_eyebrow">FLEET MANAGEMENT</p>
                <h2>Company drivers</h2>
                <p>Manage employee accounts, contact information and driving licences.</p>
            </div>

            <button type="button" className="drivers_button" onClick={() => { setMessage(''); setDialogState({ driver: null }); }}>
                + Add driver
            </button>
        </div>

        <section className="drivers_stats" aria-label="Driver overview">
            {[['Registered drivers', counts.total], ['Valid licences', counts.valid], ['Expiring in 30 days', counts.expiring], ['Expired licences', counts.expired]].map(([label, value]) =>
                <div className="drivers_stat" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                </div>)}
        </section>

        {message && <p className="drivers_notice drivers_success" role="status">{message}</p>}

        <section className="drivers_card" aria-labelledby="drivers_directory_title">
            {/*display the searchable driver directory with licence statuses and edit actions*/}
            <div className="drivers_toolbar">
                <div>
                    <h2 id="drivers_directory_title">Driver directory</h2>
                    <p>Contact details and licence records in one place.</p>
                </div>

                <button type="button" className="drivers_button drivers_secondary" disabled={loading} onClick={() => setReloadCount((count) => count + 1)}>
                    Refresh
                </button>
            </div>

            <div className="drivers_filters">
                <label>
                    <span className="drivers_sr_only">Search drivers</span>

                    <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, email or licence number" />
                </label>

                <label>
                    <span className="drivers_sr_only">Filter by licence status</span>
                    <select value={licenceFilter} onChange={(event) => setLicenceFilter(event.target.value)}>
                        <option value="all">All licences</option>
                        <option value="valid">Valid licences</option>
                        <option value="expiring">Expires within 30 days</option>
                        <option value="expired">Expired licences</option>
                        <option value="unknown">Expiry not recorded</option>
                    </select>
                </label>
            </div>

            {error && 
            <div className="drivers_notice drivers_error" role="alert">
                <p>{error}</p>
                <button type="button" className="drivers_button drivers_secondary" disabled={loading} onClick={() => setReloadCount((count) => count + 1)}>
                    Retry
                </button>
            </div>}
            {loading ? 
            <p className="drivers_empty" role="status">Loading drivers…</p> : error ? null : !visibleDrivers.length ?
                <div className="drivers_empty">
                    <h3>{drivers.length ? 'No matching drivers' : 'No drivers registered yet'}</h3>
                    <p>{drivers.length ? 'Try another search or licence filter.' : 'Register your first employee to enable driver login and vehicle requests.'}</p>

                    {!!drivers.length && 
                    <button className="drivers_button drivers_secondary" type="button" onClick={() => { setSearch(''); setLicenceFilter('all'); }}>
                        Clear filters
                    </button>}

                </div> : 
                <div className="drivers_table_scroll">
                    <table className="drivers_table">
                        <caption className="drivers_sr_only">Company drivers and licence details</caption>
                        <thead>
                            <tr>
                                <th scope="col">Driver</th>
                                <th scope="col">Phone number</th>
                                <th scope="col">Licence number</th>
                                <th scope="col">Licence type</th>
                                <th scope="col">Licence expiry</th>
                                <th scope="col">Licence status</th>
                                <th scope="col">Actions</th>
                            </tr>
                        </thead>
                        
                        <tbody>{visibleDrivers.map((driver) => {
                            const status = licenceStatus(driver.licenceExpiry, today);
                            return (
                            <tr key={driver.userId}>
                                <td>
                                    <div className="drivers_identity">
                                        <span className="drivers_avatar" aria-hidden="true">
                                            {`${driver.firstName[0] || ''}${driver.lastName[0] || ''}`.toUpperCase() || 'D'}
                                        </span>

                                        <div>
                                            <strong>{driver.firstName} {driver.lastName}</strong>
                                            <span>{driver.email}</span>
                                        </div>
                                    </div>
                                </td>
                                
                                <td>{driver.phoneNumber || '—'}</td>
                                <td>{driver.licenceNumber || '—'}</td>
                                <td>{driver.licenceType || '—'}</td>
                                <td>{formatDate(driver.licenceExpiry)}</td>
                                <td>
                                    <span className={`drivers_badge drivers_${status}`}>{licenceStatusLabels[status]}</span>
                                </td>
                                <td>
                                    <button type="button" className="drivers_button drivers_secondary drivers_small" aria-label={`Edit ${driver.firstName} ${driver.lastName}`}
                                    onClick={() => { setMessage(''); setDialogState({ driver }); }}>
                                        Edit
                                    </button>
                                </td>
                            </tr>
                            );
                        })}
                        </tbody>
                    </table>
                </div>}

            {!loading && !error && 
            <p className="drivers_footer">Showing {visibleDrivers.length} of {drivers.length} drivers. Licence status is based on the Johannesburg date.</p>
            }
        </section>

        {dialogState && 
        <DriverDialog driver={dialogState.driver} onClose={() => setDialogState(null)} onSaved={(success_message) => {
            setDialogState(null); setMessage(success_message); setReloadCount((count) => count + 1);
        }} />
        }
    </div>
    );
}

export default Drivers;