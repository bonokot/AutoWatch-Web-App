import { Navigate, useNavigate } from "react-router-dom";
import { useState } from "react";
import { api } from "../services/api";
import '../styles/login.css';
import { readSession, clearSession, getHomePath, normaliseRole } from '../utilities/authenticationSession';

export default function Login() {
    const navigate = useNavigate();

    //store login details, password visibility and request feedback
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    //redirect users with an existing session to their role's home page
    const session = readSession();
    if (session) {
        return <Navigate to={getHomePath(session.role)} replace />;
    } 

    //validate credentials, request login and save the returned session before redirecting
    async function handleSubmit(event) {
        event.preventDefault();

        setError('');
        clearSession();

        if(!email.trim() || !password) {
            setError('Your email and password are required to log in.');
            return;
        }

        try {
            setLoading(true);

            const result = await api.post('/auth/login', {
                email: email.trim(),
                password
            });

            const loginData = result?.data ?? result;
            const { token, user } = loginData || {};

            if(!token || !user || !['MANAGER', 'DRIVER'].includes(normaliseRole(user.role))) {
                throw new Error('The server returned an invalid login response.');
            }

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));

            navigate(getHomePath(user.role), {
                replace: true
            });
        }
        catch(error) {
            setError(error.data?.message || error.message || 'Unable to log in. Please try again.')
        }
        finally {
            setLoading(false);
        }
    }

    return(
        <main className="login-page">
            <section className="login-brand-panel">
                {/*display the application branding and introduction*/}
                <div className="brand-content">
                    <div className="brand-logo">
                        <span className="brand-logo-mark">A</span>
                        <span>Auto Watch</span>
                    </div>

                    <div className="brand-message">
                        <p className="eyebrow">FLEET MANAGEMENT SYSTEM</p>
                        <h1>
                            Every vehicle.
                            <br/>
                            Every journey.
                            <br/>
                            Under control.
                        </h1>

                        <p className="brand-description">
                            Manage your company fleet, coordinate vehicle bookings and monitor operations all on a single platform.
                        </p>
                    </div>

                    <div className="brand-footer">
                        <span className="status-dot"/>
                        <span>Centralised fleet operations</span>
                    </div>
                </div>
            </section>

            <section className="login-form-panel">
                {/*display the login form with password visibility, errors and loading feedback*/}
                <div className="login-form-container">
                    <div className="mobile-brand-logo">
                        <span className="brand-logo-mark">A</span>
                        <span>Auto Watch</span>
                    </div>

                    <div className="login-heading">
                        <p className="eyebrow">WELCOME BACK</p>
                        <h2>Log into your account</h2>
                        <p>Enter your organisational account details to log in.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="form-field">
                            <label htmlFor="email">Email address</label>
                            <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="name@company.co.za"
                            autoComplete="username"
                            required
                            disabled={loading}/>
                        </div>

                        <div className="form-field">
                            <div className="password-label-row">
                                <label htmlFor="password">Password</label>
                            </div>

                            <div className="password-input-wrapper">
                                <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                placeholder="Enter your password"
                                autoComplete="current-password"
                                required
                                disabled={loading} />

                                <button 
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                                disabled={loading}>
                                    {showPassword ? 'Hide' : 'Show'}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="login-error" role="alert">
                                <span aria-hidden="true">!</span>
                                <p>{error}</p>
                            </div>
                        )} 

                        <button
                        type="submit"
                        className="login-submit"
                        disabled={loading}>
                            {loading ? (
                                <>
                                <span className="login-spinner"/>
                                Signing in...
                                </>
                            ) : (
                                <>
                                Sign in
                                <span aria-hidden="true">→</span>
                                </>
                            )}
                        </button>
                    </form>

                    <p className="login-security-note">
                        Authorised company personnel only.
                    </p>

                    <footer className="login-copyright">
                        Auto Watch · Fleet Management System
                    </footer>
                </div>
            </section>
        </main>
    );
}
