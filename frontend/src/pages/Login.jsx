import { useAuth } from '../hooks/useAuth';
import './Login.css';

const Login = () => {
    const { login, loading, error } = useAuth();

    if (loading) {
        return (
            <div className="login-page">
                <div className="login-card">
                    <div className="loading-spinner"></div>
                    <p>Connecting to authentication server...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="login-page">
            <div className="login-card">
                <div className="login-icon">🏥</div>
                <h1>MedCare Hospital</h1>
                <p className="subtitle">Hospital Management System</p>

                {error && <div className="error-message">{error}</div>}

                <button className="login-btn" onClick={login}>
                    🔐 Sign In with Keycloak
                </button>

                <div className="login-info">
                    <p>Secure login powered by Keycloak IAM</p>
                    <p>Access requires valid hospital credentials</p>
                </div>
            </div>
        </div>
    );
};

export default Login;
