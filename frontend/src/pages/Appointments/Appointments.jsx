import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { appointmentsApi, patientsApi, doctorsApi } from '../../services/api';
import './Appointments.css';

const Appointments = () => {
    const { isAdmin, isDoctor } = useAuth();
    const canCreate = isAdmin() || isDoctor();

    const [appointments, setAppointments] = useState([]);
    const [patients, setPatients] = useState([]);
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [editingAppointment, setEditingAppointment] = useState(null);
    const [filter, setFilter] = useState('all');
    const [formData, setFormData] = useState({
        patient_id: '',
        doctor_id: '',
        appointment_date: '',
        status: 'scheduled',
        reason: '',
        notes: '',
        diagnosis: '',
        prescription: ''
    });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [aptsRes, patientsRes, doctorsRes] = await Promise.all([
                appointmentsApi.getAll(),
                patientsApi.getAll(),
                doctorsApi.getAvailable()
            ]);

            setAppointments(aptsRes.data.appointments || []);
            setPatients(patientsRes.data.patients || []);
            setDoctors(doctorsRes.data.doctors || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const openModal = (appointment = null) => {
        if (appointment) {
            setEditingAppointment(appointment);
            setFormData({
                patient_id: appointment.patient_id || '',
                doctor_id: appointment.doctor_id || '',
                appointment_date: appointment.appointment_date ?
                    new Date(appointment.appointment_date).toISOString().slice(0, 16) : '',
                status: appointment.status || 'scheduled',
                reason: appointment.reason || '',
                notes: appointment.notes || '',
                diagnosis: appointment.diagnosis || '',
                prescription: appointment.prescription || ''
            });
        } else {
            setEditingAppointment(null);
            setFormData({
                patient_id: '',
                doctor_id: '',
                appointment_date: '',
                status: 'scheduled',
                reason: '',
                notes: '',
                diagnosis: '',
                prescription: ''
            });
        }
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingAppointment(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingAppointment) {
                await appointmentsApi.update(editingAppointment.id, formData);
            } else {
                await appointmentsApi.create(formData);
            }
            closeModal();
            fetchData();
        } catch (err) {
            alert('Error: ' + err.message);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this appointment?')) {
            try {
                await appointmentsApi.delete(id);
                fetchData();
            } catch (err) {
                alert('Error: ' + err.message);
            }
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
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

    const filteredAppointments = appointments.filter(apt => {
        if (filter === 'all') return true;
        return apt.status === filter;
    });

    if (loading) {
        return <div className="loading">Loading appointments...</div>;
    }

    if (error) {
        return <div className="error">Error: {error}</div>;
    }

    return (
        <div className="appointments-page">
            {/* Header */}
            <div className="page-header">
                <div className="filter-tabs">
                    <button
                        className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
                        onClick={() => setFilter('all')}
                    >
                        All
                    </button>
                    <button
                        className={`filter-tab ${filter === 'scheduled' ? 'active' : ''}`}
                        onClick={() => setFilter('scheduled')}
                    >
                        Scheduled
                    </button>
                    <button
                        className={`filter-tab ${filter === 'completed' ? 'active' : ''}`}
                        onClick={() => setFilter('completed')}
                    >
                        Completed
                    </button>
                    <button
                        className={`filter-tab ${filter === 'cancelled' ? 'active' : ''}`}
                        onClick={() => setFilter('cancelled')}
                    >
                        Cancelled
                    </button>
                </div>
                {canCreate && (
                    <button className="add-btn" onClick={() => openModal()}>
                        + New Appointment
                    </button>
                )}
            </div>

            {/* Appointments Grid */}
            <div className="appointments-grid">
                {filteredAppointments.map((apt) => (
                    <div key={apt.id} className={`appointment-card ${apt.status}`}>
                        <div className="card-header">
                            <span className={`status-badge ${getStatusClass(apt.status)}`}>
                                {apt.status}
                            </span>
                            <div className="card-actions">
                                {canCreate && (
                                    <button
                                        className="edit-btn"
                                        onClick={() => openModal(apt)}
                                    >
                                        ✏️
                                    </button>
                                )}
                                {isAdmin() && (
                                    <button
                                        className="delete-btn"
                                        onClick={() => handleDelete(apt.id)}
                                    >
                                        🗑️
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className="card-body">
                            <div className="patient-info">
                                <div className="avatar">{apt.patient_name?.charAt(0) || 'P'}</div>
                                <div>
                                    <h3>{apt.patient_name}</h3>
                                    <p>with Dr. {apt.doctor_name}</p>
                                </div>
                            </div>

                            <div className="appointment-details">
                                <div className="detail-item">
                                    <span className="icon">📅</span>
                                    <span>{formatDate(apt.appointment_date)}</span>
                                </div>
                                {apt.reason && (
                                    <div className="detail-item">
                                        <span className="icon">📋</span>
                                        <span>{apt.reason}</span>
                                    </div>
                                )}
                                {apt.doctor_specialization && (
                                    <div className="detail-item">
                                        <span className="icon">🏥</span>
                                        <span>{apt.doctor_specialization}</span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {filteredAppointments.length === 0 && (
                <div className="no-data">No appointments found.</div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{editingAppointment ? 'Edit Appointment' : 'New Appointment'}</h2>
                            <button className="close-btn" onClick={closeModal}>×</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Patient *</label>
                                    <select
                                        name="patient_id"
                                        value={formData.patient_id}
                                        onChange={handleInputChange}
                                        required
                                    >
                                        <option value="">Select Patient...</option>
                                        {patients.map(p => (
                                            <option key={p.id} value={p.id}>{p.name}</option>
                                        ))}
                                    </select>
                                </div>
                                {/* Only show doctor selection for admin */}
                                {isAdmin() && (
                                    <div className="form-group">
                                        <label>Doctor *</label>
                                        <select
                                            name="doctor_id"
                                            value={formData.doctor_id}
                                            onChange={handleInputChange}
                                            required
                                        >
                                            <option value="">Select Doctor...</option>
                                            {doctors.map(d => (
                                                <option key={d.id} value={d.id}>
                                                    Dr. {d.name} ({d.specialization})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                {/* Show info for doctors */}
                                {isDoctor() && !isAdmin() && (
                                    <div className="form-group">
                                        <label>Doctor</label>
                                        <input
                                            type="text"
                                            value="You (Auto-assigned)"
                                            disabled
                                            className="disabled-input"
                                        />
                                    </div>
                                )}
                                <div className="form-group">
                                    <label>Date & Time *</label>
                                    <input
                                        type="datetime-local"
                                        name="appointment_date"
                                        value={formData.appointment_date}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Status</label>
                                    <select
                                        name="status"
                                        value={formData.status}
                                        onChange={handleInputChange}
                                    >
                                        <option value="scheduled">Scheduled</option>
                                        <option value="completed">Completed</option>
                                        <option value="cancelled">Cancelled</option>
                                        <option value="no-show">No Show</option>
                                    </select>
                                </div>
                                <div className="form-group full-width">
                                    <label>Reason for Visit</label>
                                    <input
                                        type="text"
                                        name="reason"
                                        value={formData.reason}
                                        onChange={handleInputChange}
                                        placeholder="e.g., Regular checkup, Follow-up"
                                    />
                                </div>
                                <div className="form-group full-width">
                                    <label>Notes</label>
                                    <textarea
                                        name="notes"
                                        value={formData.notes}
                                        onChange={handleInputChange}
                                        rows="2"
                                        placeholder="Additional notes..."
                                    />
                                </div>
                                {editingAppointment && (
                                    <>
                                        <div className="form-group full-width">
                                            <label>Diagnosis</label>
                                            <textarea
                                                name="diagnosis"
                                                value={formData.diagnosis}
                                                onChange={handleInputChange}
                                                rows="2"
                                                placeholder="Medical diagnosis..."
                                            />
                                        </div>
                                        <div className="form-group full-width">
                                            <label>Prescription</label>
                                            <textarea
                                                name="prescription"
                                                value={formData.prescription}
                                                onChange={handleInputChange}
                                                rows="2"
                                                placeholder="Prescribed medications..."
                                            />
                                        </div>
                                    </>
                                )}
                            </div>
                            <div className="form-actions">
                                <button type="button" className="cancel-btn" onClick={closeModal}>
                                    Cancel
                                </button>
                                <button type="submit" className="submit-btn">
                                    {editingAppointment ? 'Update' : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Appointments;
