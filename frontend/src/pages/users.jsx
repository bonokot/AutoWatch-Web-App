import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';

//validate account lists returned by the API
function readList(result) {
    const rows = Array.isArray(result) ? result : result?.data;
    if (!Array.isArray(rows) || rows.some((row) => !row || row.userId == null)) {
        throw new Error('The server returned an invalid account list.');
    }

    return rows;
}

function blankForm() {
    return { firstName: '', lastName: '', email: '', phoneNumber: '', password: '',
        role: 'Manager', licenceNumber: '', licenceType: '', licenceExpiry: '' };
}

//identify account roles from membership in the driver and manager lists
function accountRole(userId, drivers, managers) {
    const roles = [];
    if (managers.has(String(userId))) roles.push('Manager');
    if (drivers.has(String(userId))) roles.push('Driver');

    return roles.join(' / ') || 'Unassigned';
}

function Users() {
    const [users, setUsers] = useState([]);
    const [drivers, setDrivers] = useState(new Set());
    const [managers, setManagers] = useState(new Set());
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('All');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [formError, setFormError] = useState('');
    const [message, setMessage] = useState('');
    const [reloadCount, setReloadCount] = useState(0);
    const [editor, setEditor] = useState(null);
    const [form, setForm] = useState(blankForm);
    const submittingRef = useRef(false);
    const firstInputRef = useRef(null);
    const openerRef = useRef(null);

    //load users and role memberships together whenever the page opens or refreshes
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');
        Promise.all([api.get('/users'), api.get('/drivers'), api.get('/managers')])
            .then(([userResult, driverResult, managerResult]) => {
                const userRows = readList(userResult);
                const driverRows = readList(driverResult);
                const managerRows = readList(managerResult);

                if (!active) return;

                setUsers(userRows);
                setDrivers(new Set(driverRows.map((row) => String(row.userId))));
                setManagers(new Set(managerRows.map((row) => String(row.userId))));
            })
            .catch((requestError) => {
                if (active) setError(requestError.message || 'Unable to load users.');
            })
            .finally(() => { 
                if (active) setLoading(false); 
            });
        return () => { active = false; };
    }, [reloadCount]);

    useEffect(() => {
        if (editor) {
            firstInputRef.current?.focus();
        }
    }, [editor]);

    //prepare the account editor for creation or editing and remember the button that opened it
    function openEditor(user, event) {
        openerRef.current = event.currentTarget;
        setEditor(user ? { userId: user.userId } : { userId: null });
        setForm({ ...blankForm(), ...(user ? {
            firstName: user.firstName || '', lastName: user.lastName || '',
            email: user.email || '', phoneNumber: user.phoneNumber || ''
        } : {}) });
        setFormError('');
        setMessage('');
    }

    //clear the editor and restore keyboard focus when no submission is running
    function closeEditor() {
        if (submittingRef.current) return;
        setEditor(null);
        setForm(blankForm());
        setFormError('');
        openerRef.current?.focus();
    }

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    //validate account details, create the selected account role or update an existing profile
    async function handleSubmit(event) {
        event.preventDefault();
        if (!editor || submittingRef.current) return;

        const contact = {
            firstName: form.firstName.trim(), lastName: form.lastName.trim(),
            email: form.email.trim(), phoneNumber: form.phoneNumber.trim()
        };

        if (!contact.firstName || !contact.lastName || !contact.email) {
            setFormError('Enter a first name, last name and email address.');
            return;
        }

        const creating = editor.userId === null;

        if (creating && !form.password.trim()) {
            setFormError('Enter an initial password.');
            return;
        }

        if (creating && form.role === 'Driver' &&
            (!form.licenceNumber.trim() || !form.licenceType.trim() || !form.licenceExpiry)) {
            setFormError('Complete all three driving licence fields.');
            return;
        }

        submittingRef.current = true;
        setSaving(true);
        setFormError('');
        setMessage('');

        try {
            if (creating) {
                const payload = { ...contact, password: form.password };
                if (form.role === 'Driver') {
                    Object.assign(payload, {
                        licenceNumber: form.licenceNumber.trim(),
                        licenceType: form.licenceType.trim(), licenceExpiry: form.licenceExpiry
                    });
                }

                await api.post(form.role === 'Driver' ? '/drivers' : '/managers', payload);
                setMessage(`${form.role} account created successfully.`);
                setReloadCount((count) => count + 1);
            } 
            else {
                await api.put(`/users/${editor.userId}`, contact);
                setUsers((current) => current.map((user) =>
                    String(user.userId) === String(editor.userId) ? { ...user, ...contact } : user));
                setMessage('Account contact details updated successfully.');
            }

            setEditor(null);
            setForm(blankForm());
            openerRef.current?.focus();
        } 
        catch (requestError) {
            setFormError(requestError.message || 'Unable to save this account.');
        } 
        finally {
            submittingRef.current = false;
            setSaving(false);
        }
    }

    //filter accounts by role and matching profile details
    const searchText = search.trim().toLowerCase();
    const visibleUsers = users.filter((user) => {
        const role = accountRole(user.userId, drivers, managers);
        const matchesRole = roleFilter === 'All' ||
            (roleFilter === 'Driver' && drivers.has(String(user.userId))) ||
            (roleFilter === 'Manager' && managers.has(String(user.userId))) ||
            (roleFilter === 'Unassigned' && role === 'Unassigned');

        return matchesRole && [user.userId, user.firstName, user.lastName, user.email,
            user.phoneNumber, role].filter((value) => value != null)
            .join(' ').toLowerCase().includes(searchText);
    });

    const creating = editor?.userId === null;

    return (
        <div className="users-page">
            <div className="page-heading">
                <div>
                    <h1>Users</h1>
                    <p>Manage fleet accounts and contact details.</p>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-secondary" disabled={loading || Boolean(editor)}
                        onClick={() => setReloadCount((count) => count + 1)}>
                        {loading ? 'Refreshing…' : 'Refresh'}
                    </button>

                    <button type="button" className="btn btn-primary" disabled={loading || Boolean(editor) || Boolean(error)}
                    onClick={(event) => openEditor(null, event)}>
                        Add user
                    </button>
                </div>
            </div>

            {message && <p role="status">{message}</p>}
            {error && <p className="error-message" role="alert">{error} Use Refresh to try again.</p>}
            {editor && (
                <section className="card" aria-labelledby="user_editor_title" style={{ marginBottom: 24 }}>
                    {/*display the account form, including role and licence fields when creating a driver*/}
                    <h2 id="user_editor_title">{creating ? 'Create an account' : 'Edit contact details'}</h2>
                    <p>{creating ? 'Choose the account role before entering the details.' :
                        'Role and driving licence details are kept with the existing account.'}</p>
                    {formError && <p className="error-message" role="alert">{formError}</p>}

                    <form onSubmit={handleSubmit}>
                        <fieldset disabled={saving} style={{ border: 0, margin: 0, padding: 0 }}>
                            <div className="form-grid">
                                {creating && 
                                <div className="form-group full-width">
                                    <label htmlFor="user_role">Account role</label>
                                    <select id="user_role" name="role" value={form.role} onChange={handleChange}>
                                        <option>Manager</option>
                                        <option>Driver</option>
                                    </select>
                                </div>}

                                {[
                                    ['firstName', 'First name', 'text'], ['lastName', 'Last name', 'text'],
                                    ['email', 'Email address', 'email'], ['phoneNumber', 'Phone number (optional)', 'tel']
                                ].map(([name, label, type]) => 
                                <div className="form-group" key={name}>
                                    <label htmlFor={`user_${name}`}>{label}</label>
                                    <input ref={name === 'firstName' ? firstInputRef : undefined}
                                        id={`user_${name}`} name={name} type={type} value={form[name]}
                                        onChange={handleChange} required={name !== 'phoneNumber'} />
                                </div>)}

                                {creating && 
                                <div className="form-group full-width">
                                    <label htmlFor="user_password">Initial password</label>
                                    <input id="user_password" name="password" type="password" autoComplete="new-password"
                                        value={form.password} onChange={handleChange} required />
                                </div>}

                                {creating && form.role === 'Driver' && <>
                                    <div className="form-group">
                                        <label htmlFor="user_licence_number">Licence number</label>
                                        <input id="user_licence_number" name="licenceNumber" value={form.licenceNumber}
                                            onChange={handleChange} required />
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="user_licence_type">Licence type</label>
                                        <input id="user_licence_type" name="licenceType" value={form.licenceType}
                                            onChange={handleChange} required aria-describedby="licence_type_help" />
                                        <small id="licence_type_help">Use a licence type accepted by your Drivers module.</small>
                                    </div>

                                    <div className="form-group">
                                        <label htmlFor="user_licence_expiry">Licence expiry</label>
                                        <input id="user_licence_expiry" name="licenceExpiry" type="date"
                                            value={form.licenceExpiry} onChange={handleChange} required />
                                    </div>
                                </>}
                            </div>

                            <div className="form-actions">
                                <button type="button" className="btn btn-secondary" onClick={closeEditor}>Cancel</button>
                                <button type="submit" className="btn btn-primary">
                                    {saving ? 'Saving…' : creating ? 'Create account' : 'Save changes'}
                                </button>
                            </div>
                        </fieldset>
                    </form>
                </section>
            )}

            <section className="card" aria-labelledby="user_list_title">
                <h2 id="user_list_title">Account directory</h2>
                <div className="form-grid" style={{ marginBottom: 24 }}>
                    <div className="form-group">
                        <label htmlFor="user_search">Search accounts</label>
                        <input id="user_search" type="search" value={search}
                            onChange={(event) => setSearch(event.target.value)} placeholder="Name, email, phone or user ID" />
                    </div>

                    <div className="form-group">
                        <label htmlFor="user_roleFilter">Role</label>
                        <select id="user_roleFilter" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
                            {['All', 'Manager', 'Driver', 'Unassigned'].map((role) => <option key={role}>{role}</option>)}
                        </select>
                    </div>
                </div>

                {loading ? <p role="status">Loading accounts…</p> : !error && <>
                    {visibleUsers.length ? 
                    <div className="table-container" tabIndex={0} role="region" aria-label="User accounts">
                        <table>
                            <thead>
                                <tr>
                                    {['User', 'Name', 'Email', 'Phone', 'Role', 'Actions'].map((title) =>
                                    <th key={title} scope="col">{title}</th>)}
                                </tr>
                            </thead>
                            
                            <tbody>{visibleUsers.map((user) => 
                                <tr key={user.userId}>
                                    <td>#{user.userId}</td>
                                    <td>{user.firstName} {user.lastName}</td>
                                    <td>{user.email}</td>
                                    <td>{user.phoneNumber || '—'}</td>
                                    <td>{accountRole(user.userId, drivers, managers)}</td>
                                    <td>
                                        <button type="button" className="btn btn-secondary" disabled={Boolean(editor)}
                                        aria-label={`Edit ${user.firstName} ${user.lastName}`}
                                        onClick={(event) => openEditor(user, event)}>
                                            Edit
                                        </button>
                                    </td>
                                </tr>)}
                            </tbody>
                        </table>
                    </div> : 
                    <p className="empty-state">{users.length ? 'No accounts match these filters.' : 'No accounts have been created yet.'}</p>}
                    <p className="text-small muted" role="status">Showing {visibleUsers.length} of {users.length} users.</p>
                </>}
            </section>
        </div>
    );
}

export default Users;
