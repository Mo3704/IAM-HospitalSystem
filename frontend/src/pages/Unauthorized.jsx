import './Unauthorized.css';
import { Link } from 'react-router-dom';

const Unauthorized = () => {
    return (
        <div className="unauthorized-page">
            <div className="unauthorized-card">
                <div className="icon">🚫</div>
                <h1>Access Denied</h1>
                <p>You don't have permission to access this page.</p>
                <p className="hint">Contact your administrator if you believe this is an error.</p>
                <Link to="/" className="back-btn">← Back to Dashboard</Link>
            </div>
        </div>
    );
};

export default Unauthorized;
