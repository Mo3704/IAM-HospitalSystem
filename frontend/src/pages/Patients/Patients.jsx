import { useState, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { patientsApi } from '../../services/api';
import './Patients.css';

const Patients = () => {
    const { isAdmin } = useAuth();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingPatient, setEditingPatient] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        date_of_birth: '',
        gender: 'male',
        phone: '',
        email: '',
        address: '',
        blood_type: '',
        medical_history: '',
        emergency_contact: '',
        emergency_phone: ''
    });

    useEffect(() => {
        fetchPatients();
    }, []);

    const fetchPatients = async () => {
        try {
            setLoading(true);
            const response = await patientsApi.getAll();
            setPatients(response.data.patients || []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (e) => {
        const query = e.target.value;
        setSearchQuery(query);

        if (query.length >= 2) {
            try {
                const response = await patientsApi.search(query);
                setPatients(response.data.patients || []);
            } catch (err) {
                console.error('Search error:', err);
            }
        } else if (query.length === 0) {
            fetchPatients();
        }
    };

    const openModal = (patient = null) => {
        if (patient) {
            setEditingPatient(patient);
            setFormData({
                name: patient.name || '',
                date_of_birth: patient.date_of_birth || '',
                gender: patient.gender || 'male',
                phone: patient.phone || '',
                email: patient.email || '',
                address: patient.address || '',
                blood_type: patient.blood_type || '',
                medical_history: patient.medical_history || '',
                emergency_contact: patient.emergency_contact || '',
                emergency_phone: patient.emergency_phone || ''
            });
        } else {
            setEditingPatient(null);
            setFormData({
                name: '',
                date_of_birth: '',
                gender: 'male',
                phone: '',
                email: '',
                address: '',
                blood_type: '',
                medical_history: '',
                emergency_contact: '',
                emergency_phone: ''
            });
        }
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingPatient(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingPatient) {
                await patientsApi.update(editingPatient.id, formData);
            } else {
                await patientsApi.create(formData);
            }
            closeModal();
            fetchPatients();
        } catch (err) {
            alert('Error: ' + err.message);
        }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this patient?')) {
            try {
                await patientsApi.delete(id);
                fetchPatients();
            } catch (err) {
                alert('Error: ' + err.message);
            }
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    if (loading) {
        return <div className="loading">Loading patients...</div>;
    }

    if (error) {
        return <div className="error">Error: {error}</div>;
    }

    return (
        <div className="patients-page">
            {/* Header */}
            <div className="page-header">
                <div className="header-left">
                    <input
                        type="text"
                        placeholder="Search patients..."
                        value={searchQuery}
                        onChange={handleSearch}
                        className="search-input"
                    />
                </div>
                {isAdmin() && (
                    <button className="add-btn" onClick={() => openModal()}>
                        + Add Patient
                    </button>
                )}
            </div>

            {/* Patients Table */}
            <div className="table-container">
                <table className="data-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Date of Birth</th>
                            <th>Gender</th>
                            <th>Phone</th>
                            <th>Email</th>
                            <th>Blood Type</th>
                            {isAdmin() && <th>Actions</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {patients.map((patient) => (
                            <tr key={patient.id}>
                                <td className="name-cell">
                                    <div className="avatar">{patient.name.charAt(0)}</div>
                                    {patient.name}
                                </td>
                                <td>{patient.date_of_birth}</td>
                                <td className="capitalize">{patient.gender}</td>
                                <td>{patient.phone || '-'}</td>
                                <td>{patient.email || '-'}</td>
                                <td>
                                    {patient.blood_type && (
                                        <span className="blood-type">{patient.blood_type}</span>
                                    )}
                                </td>
                                {isAdmin() && (
                                    <td className="actions-cell">
                                        <button
                                            className="edit-btn"
                                            onClick={() => openModal(patient)}
                                        >
                                            ✏️
                                        </button>
                                        <button
                                            className="delete-btn"
                                            onClick={() => handleDelete(patient.id)}
                                        >
                                            🗑️
                                        </button>
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>

                {patients.length === 0 && (
                    <div className="no-data">No patients found.</div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{editingPatient ? 'Edit Patient' : 'Add New Patient'}</h2>
                            <button className="close-btn" onClick={closeModal}>×</button>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-grid">
                                <div className="form-group">
                                    <label>Full Name *</label>
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Date of Birth *</label>
                                    <input
                                        type="date"
                                        name="date_of_birth"
                                        value={formData.date_of_birth}
                                        onChange={handleInputChange}
                                        required
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Gender *</label>
                                    <select
                                        name="gender"
                                        value={formData.gender}
                                        onChange={handleInputChange}
                                        required
                                    >
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Blood Type</label>
                                    <select
                                        name="blood_type"
                                        value={formData.blood_type}
                                        onChange={handleInputChange}
                                    >
                                        <option value="">Select...</option>
                                        <option value="A+">A+</option>
                                        <option value="A-">A-</option>
                                        <option value="B+">B+</option>
                                        <option value="B-">B-</option>
                                        <option value="AB+">AB+</option>
                                        <option value="AB-">AB-</option>
                                        <option value="O+">O+</option>
                                        <option value="O-">O-</option>
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>Phone</label>
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Email</label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleInputChange}
                                    />
                                </div>
                                <div className="form-group full-width">
                                    <label>Address</label>
                                    <input
                                        type="text"
                                        name="address"
                                        value={formData.address}
                                        onChange={handleInputChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Emergency Contact</label>
                                    <input
                                        type="text"
                                        name="emergency_contact"
                                        value={formData.emergency_contact}
                                        onChange={handleInputChange}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Emergency Phone</label>
                                    <input
                                        type="tel"
                                        name="emergency_phone"
                                        value={formData.emergency_phone}
                                        onChange={handleInputChange}
                                    />
                                </div>
                                <div className="form-group full-width">
                                    <label>Medical History</label>
                                    <textarea
                                        name="medical_history"
                                        value={formData.medical_history}
                                        onChange={handleInputChange}
                                        rows="3"
                                    />
                                </div>
                            </div>
                            <div className="form-actions">
                                <button type="button" className="cancel-btn" onClick={closeModal}>
                                    Cancel
                                </button>
                                <button type="submit" className="submit-btn">
                                    {editingPatient ? 'Update' : 'Create'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Patients;
