import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { patientsApi, appointmentsApi, doctorsApi } from '../../services/api';
import './Dashboard.css';

const Dashboard = () => {
    const { user, isAdmin, isDoctor, isNurse } = useAuth();
    const [stats, setStats] = useState({
        patients: 0,
        appointments: 0,
        todayAppointments: 0,
        doctors: 0
    });
    const [upcomingAppointments, setUpcomingAppointments] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);

            // Fetch patients count
            const patientsRes = await patientsApi.getAll();

            // Fetch today's appointments
            const todayRes = await appointmentsApi.getToday();

            // Fetch upcoming appointments
            const upcomingRes = await appointmentsApi.getUpcoming();

            // Fetch doctors count (admin only)
            let doctorsCount = 0;
            if (isAdmin()) {
                const doctorsRes = await doctorsApi.getAll();
                doctorsCount = doctorsRes.data.total || 0;
            }

            setStats({
                patients: patientsRes.data.total || 0,
                appointments: patientsRes.data.total || 0,
                todayAppointments: todayRes.data.total || 0,
                doctors: doctorsCount
            });

            setUpcomingAppointments(upcomingRes.data.appointments || []);

        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
        }
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 18) return 'Good Afternoon';
        return 'Good Evening';
    };

    const formatDate = (dateString) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getStatusClass = (status) => {
        const classes = {
            'scheduled': 'status-scheduled',
            'completed': 'status-completed',
            'cancelled': 'status-cancelled',
            'no-show': 'status-noshow'
        };
        return classes[status] || '';
    };

    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="loading-spinner"></div>
                <p>Loading dashboard...</p>
            </div>
        );
    }

    return (
        <div className="dashboard">
            {/* Welcome Section */}
            <div className="welcome-section">
                <div className="welcome-content">
                    <h1>{getGreeting()}, {user?.firstName || user?.name}! 👋</h1>
                    <p>Here's what's happening at MedCare Hospital today.</p>
                </div>
                <div className="date-display">
                    {new Date().toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                    })}
                </div>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card patients">
                    <div className="stat-icon">👥</div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.patients}</span>
                        <span className="stat-label">Total Patients</span>
                    </div>
                </div>

                <div className="stat-card appointments">
                    <div className="stat-icon">📅</div>
                    <div className="stat-info">
                        <span className="stat-value">{stats.todayAppointments}</span>
                        <span className="stat-label">Today's Appointments</span>
                    </div>
                </div>

                {isAdmin() && (
                    <div className="stat-card doctors">
                        <div className="stat-icon">👨‍⚕️</div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.doctors}</span>
                            <span className="stat-label">Active Doctors</span>
                        </div>
                    </div>
                )}

                <div className="stat-card quick-actions">
                    <div className="stat-icon">⚡</div>
                    <div className="stat-info">
                        <span className="stat-label">Quick Actions</span>
                        <div className="action-buttons">
                            {isAdmin() && (
                                <a href="/patients" className="action-btn">+ Add Patient</a>
                            )}
                            {(isDoctor() || isAdmin()) && (
                                <a href="/appointments" className="action-btn">+ New Appointment</a>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Upcoming Appointments */}
            <div className="dashboard-section">
                <h2>📋 Upcoming Appointments</h2>
                {upcomingAppointments.length > 0 ? (
                    <div className="appointments-table">
                        <table>
                            <thead>
                                <tr>
                                    <th>Patient</th>
                                    <th>Doctor</th>
                                    <th>Date & Time</th>
                                    <th>Reason</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {upcomingAppointments.slice(0, 5).map((apt) => (
                                    <tr key={apt.id}>
                                        <td>{apt.patient_name}</td>
                                        <td>{apt.doctor_name}</td>
                                        <td>{formatDate(apt.appointment_date)}</td>
                                        <td>{apt.reason || '-'}</td>
                                        <td>
                                            <span className={`status-badge ${getStatusClass(apt.status)}`}>
                                                {apt.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="no-data">
                        <p>No upcoming appointments scheduled.</p>
                    </div>
                )}
            </div>

            {/* Role-based Info */}
            <div className="role-info">
                <div className="role-card">
                    <h3>Your Permissions</h3>
                    <ul>
                        <li>✅ View patients and appointments</li>
                        {(isDoctor() || isAdmin()) && (
                            <>
                                <li>✅ Create and update appointments</li>
                                <li>✅ Add diagnosis and prescriptions</li>
                            </>
                        )}
                        {isAdmin() && (
                            <>
                                <li>✅ Manage patients (CRUD)</li>
                                <li>✅ Manage doctors (CRUD)</li>
                                <li>✅ Delete appointments</li>
                            </>
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
