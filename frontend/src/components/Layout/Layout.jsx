import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import './Layout.css';

const Layout = ({ children }) => {
    const { user, logout, isAdmin, isDoctor, isNurse } = useAuth();
    const location = useLocation();

    const isActive = (path) => location.pathname === path;

    const getRoleBadge = () => {
        if (isAdmin()) return { text: 'Admin', className: 'admin' };
        if (isDoctor()) return { text: 'Doctor', className: 'doctor' };
        if (isNurse()) return { text: 'Nurse', className: 'nurse' };
        return { text: 'Staff', className: '' };
    };

    const roleBadge = getRoleBadge();

    const getPageTitle = () => {
        switch (location.pathname) {
            case '/': return 'Dashboard';
            case '/patients': return 'Patients';
            case '/appointments': return 'Appointments';
            case '/doctors': return 'Doctors Management';
            default: return 'Dashboard';
        }
    };

    return (
        <div className="layout">
            {/* Sidebar */}
            <aside className="sidebar">
                <div className="logo">
                    <div className="logo-icon">🏥</div>
                    <div className="logo-text">
                        <h1>MedCare</h1>
                        <p>Hospital System</p>
                    </div>
                </div>

                <nav className="nav">
                    <Link to="/" className={`nav-item ${isActive('/') ? 'active' : ''}`}>
                        <span className="nav-icon">📊</span>
                        Dashboard
                    </Link>

                    <Link to="/patients" className={`nav-item ${isActive('/patients') ? 'active' : ''}`}>
                        <span className="nav-icon">👥</span>
                        Patients
                    </Link>

                    <Link to="/appointments" className={`nav-item ${isActive('/appointments') ? 'active' : ''}`}>
                        <span className="nav-icon">📅</span>
                        Appointments
                    </Link>

                    {isAdmin() && (
                        <Link to="/doctors" className={`nav-item ${isActive('/doctors') ? 'active' : ''}`}>
                            <span className="nav-icon">👨‍⚕️</span>
                            Doctors
                        </Link>
                    )}
                </nav>

                <div className="user-section">
                    <div className="user-info">
                        <div className="user-avatar">
                            {user?.name?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="user-details">
                            <h3>{user?.name || 'User'}</h3>
                            <span className={`user-role ${roleBadge.className}`}>
                                {roleBadge.text}
                            </span>
                        </div>
                    </div>
                    <button className="logout-btn" onClick={logout}>
                        🚪 Logout
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                <header className="header">
                    <h2 className="page-title">{getPageTitle()}</h2>
                    <div className="welcome-text">
                        Welcome, <strong>{user?.firstName || user?.name}</strong>
                    </div>
                </header>

                <div className="content">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default Layout;
