import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { clearSession } from '../utilities/authenticationSession';

const emptyProfile = { firstName: '', lastName: '', email: '', phoneNumber: '' };
const emptyLicence = { licenceNumber: '', licenceType: '', licenceExpiry: '' };
const emptyPassword = { currentPassword: '', newPassword: '', confirmPassword: '' };

//prepare profile and licence values for the account forms
function profileValues(account) {
    return Object.fromEntries(Object.keys(emptyProfile).map((key) => [key, account[key] ?? '']));
}

function licenceValues(account) {
    return Object.fromEntries(Object.keys(emptyLicence).map((key) => [key, account[key] ?? '']));
}

//validate the account details returned by the API
function readAccount(result) {
    const account = result?.data;

    if (!account || account.userId == null) {
        throw new Error('The server returned invalid account details.');
    }
    
    return account;
}

//update the locally stored profile and notify other components of account changes
function syncCachedUser(account) {
    try {
        const user = JSON.parse(localStorage.getItem('user') || 'null');

        if (user && String(user.userId) === String(account.userId)) {
            localStorage.setItem('user', JSON.stringify({ ...user, ...profileValues(account) }));
            window.dispatchEvent(new Event('account-updated'));
        }
    } 
    catch { 
        /* Account has already been saved; a cache failure must not report it as unsaved. */ 
    }
}

function AccountSettings() {
    const navigate = useNavigate();
    const [account, setAccount] = useState(null);
    const [profile, setProfile] = useState({ ...emptyProfile });
    const [licence, setLicence] = useState({ ...emptyLicence });
    const [password, setPassword] = useState({ ...emptyPassword });
    const [emailPassword, setEmailPassword] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState('');
    const [error, setError] = useState('');
    const [feedback, setFeedback] = useState({});
    const [reloadCount, setReloadCount] = useState(0);
    const submittingRef = useRef(false);

    //load account details and populate the profile and licence forms
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        api.get('/account').then((result) => {
            const loaded = readAccount(result);
            if (!active) return;
            setAccount(loaded);
            setProfile(profileValues(loaded));
            setLicence(licenceValues(loaded));
        })
        .catch((requestError) => {
            if (active) setError(requestError.message || 'Unable to load account settings.');
        })
        .finally(() => { 
            if (active) setLoading(false); 
        });

        return () => { active = false; };
    }, [reloadCount]);

    //detect email changes and check licence expiry against today's Johannesburg date
    const emailChanged = Boolean(account && profile.email.trim().toLowerCase() !== account.email.toLowerCase());
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Johannesburg', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(new Date()).map(({ type, value }) => [type, value]));
    const today = `${parts.year}-${parts.month}-${parts.day}`;
    const expired = account?.licenceExpiry && account.licenceExpiry < today;

    function updateForm(setter, event) {
        const { name, value } = event.target;
        setter((current) => ({ ...current, [name]: value }));
    }

    //save the selected account section and display its success or error feedback
    async function saveSection(section, event) {
        event.preventDefault();
        if (submittingRef.current) return;

        if (section === 'password' && password.newPassword !== password.confirmPassword) {
            setFeedback((current) => ({ ...current, password: { error: 'The new passwords do not match.' } }));
            return;
        }

        submittingRef.current = true;
        setSaving(section);
        setFeedback((current) => ({ ...current, [section]: {} }));

        try {
            let payload;
            if (section === 'profile') {
                payload = { ...profile, currentPassword: emailPassword };
            }

            if (section === 'licence') {
                payload = { ...licence };
            }

            if (section === 'password') {
                payload = { ...password };
            }

            const result = await api.put(`/account/${section}`, payload);

            //clear the session after a password change and return the driver to login
            if (section === 'password') {
                setPassword({ ...emptyPassword });
                clearSession();
                navigate('/login', { replace: true, state: { message: 'Password changed. Sign in with your new password.' } });
                return;
            }

            const updated = readAccount(result);
            setAccount(updated);

            if (section === 'profile') {
                setProfile(profileValues(updated));
                setEmailPassword('');
                syncCachedUser(updated);
            } 
            else {
                setLicence(licenceValues(updated));
            }

            setFeedback((current) => ({ ...current, [section]: { message: result.message || 'Changes saved.' } }));
        } 
        catch (requestError) {
            if (requestError.status === 401) {
                clearSession();
                navigate('/login', { replace: true });
                return;
            }

            setFeedback((current) => ({ ...current, [section]: { error: requestError.message || 'Unable to save changes.' } }));
        } 
        finally {
            submittingRef.current = false;
            setSaving('');
        }
    }

    function sectionFeedback(section) {
        return <>
            {feedback[section]?.error && <p className="error-message" role="alert">{feedback[section].error}</p>}
            {feedback[section]?.message && <p role="status">{feedback[section].message}</p>}
        </>;
    }

    if (loading) return <p className="loading-state" role="status">Loading account settings…</p>;
    if (error) return (
    <section className="card">
        <p className="error-message" role="alert">{error}</p>
        <button type="button" className="btn btn-secondary" onClick={() => setReloadCount((count) => count + 1)}>Try again</button>
    </section>
    );

    return (
    <div className="account-settings-page">
        <div className="page-heading">
            <div>
                <h1>Account settings</h1>
                <p>Keep your contact, licence and sign-in details up to date.</p>
            </div>
        </div>

        <section className="card" aria-labelledby="profile_title" style={{ marginBottom: 24 }}>
            {/*edit contact details and request the current password when changing email*/}
            <h2 id="profile_title">Personal details</h2>
            {sectionFeedback('profile')}

            <form onSubmit={(event) => saveSection('profile', event)}>
                <fieldset disabled={Boolean(saving)} style={{ border: 0, padding: 0, margin: 0 }}>
                    <div className="form-grid">
                        {[
                            ['firstName', 'First name', 'text', 'given-name'], ['lastName', 'Last name', 'text', 'family-name'],
                            ['email', 'Email address', 'email', 'email'], ['phoneNumber', 'Phone number (optional)', 'tel', 'tel']
                        ].map(([name, label, type, complete]) => 
                        <div className="form-group" key={name}>
                            <label htmlFor={`account_${name}`}>{label}</label>
                            <input id={`account_${name}`} name={name} type={type} autoComplete={complete}
                                value={profile[name]} required={name !== 'phoneNumber'}
                                onChange={(event) => updateForm(setProfile, event)} />
                        </div>)}

                        {emailChanged && 
                        <div className="form-group full-width">
                            <label htmlFor="account_emailPassword">Current password to confirm email change</label>
                            <input id="account_emailPassword" type="password" autoComplete="current-password"
                                value={emailPassword} onChange={(event) => setEmailPassword(event.target.value)} required />
                            <small>Your updated email becomes your sign-in address.</small>
                        </div>}
                    </div>

                    <div className="form-actions">
                        <button type="submit" className="btn btn-primary">
                            {saving === 'profile' ? 'Saving…' : 'Save personal details'}
                        </button>
                    </div>
                </fieldset>
            </form>
        </section>
        
        <section className="card" aria-labelledby="licence_title" style={{ marginBottom: 24 }}>
            {/*edit driving licence details*/}
            <h2 id="licence_title">Driving licence</h2>
            {expired && <p role="status">Your recorded licence has expired. Update it after renewal.</p>}
            {sectionFeedback('licence')}

            <form onSubmit={(event) => saveSection('licence', event)}>
                <fieldset disabled={Boolean(saving)} style={{ border: 0, padding: 0, margin: 0 }}>
                    <div className="form-grid">
                        {[
                            ['licenceNumber', 'Licence number', 'text'], ['licenceType', 'Licence type', 'text'],
                            ['licenceExpiry', 'Expiry date', 'date']
                        ].map(([name, label, type]) => 
                        <div className="form-group" key={name}>
                            <label htmlFor={`account_${name}`}>{label}</label>
                            <input id={`account_${name}`} name={name} type={type} value={licence[name]}
                                onChange={(event) => updateForm(setLicence, event)} required />
                        </div>)}
                    </div>

                    <div className="form-actions">
                        <button type="submit" className="btn btn-primary">
                            {saving === 'licence' ? 'Saving…' : 'Save licence details'}
                        </button></div>
                </fieldset>
            </form>
        </section>

        <section className="card" aria-labelledby="password_title">
            {/*change the account password using the current password and matching new entries*/}
            <h2 id="password_title">Change password</h2>
            <p>Use at least 12 characters. Changing your password signs you out on all devices.</p>
            {sectionFeedback('password')}

            <form onSubmit={(event) => saveSection('password', event)}>
                <fieldset disabled={Boolean(saving)} style={{ border: 0, padding: 0, margin: 0 }}>
                    <div className="form-grid">
                        {[
                            ['currentPassword', 'Current password', 'current-password'],
                            ['newPassword', 'New password', 'new-password'],
                            ['confirmPassword', 'Confirm new password', 'new-password']
                        ].map(([name, label, complete]) => 
                        <div className="form-group" key={name}>
                            <label htmlFor={`account_${name}`}>{label}</label>
                            <input id={`account_${name}`} name={name} type="password" autoComplete={complete}
                                value={password[name]} onChange={(event) => updateForm(setPassword, event)} required />
                        </div>)}
                    </div>

                    <div className="form-actions">
                        <button type="submit" className="btn btn-primary">
                            {saving === 'password' ? 'Changing…' : 'Change password'}
                        </button>
                    </div>
                </fieldset>
            </form>
        </section>
    </div>
    );
}

export default AccountSettings;
