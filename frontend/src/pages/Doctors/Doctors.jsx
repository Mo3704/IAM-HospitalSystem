import { useState, useEffect } from 'react';
import { doctorsApi } from '../../services/api';
import './Doctors.css';

const Doctors = () => {
    const [doctors, setDoctors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingDoctor, setEditingDoctor] = useState(null);
    const [formData, setFormData] = useState({
        name: '', specialization: '', phone: '', email: '',
        license_number: '', department: '', available: true
    });

    useEffect(() => { fetchDoctors(); }, []);

    const fetchDoctors = async () => {
        try {
            setLoading(true);
            const res = await doctorsApi.getAll();
            setDoctors(res.data.doctors || []);
        } finally { setLoading(false); }
    };

    const openModal = (doc = null) => {
        setEditingDoctor(doc);
        setFormData(doc ? {
            name: doc.name || '', specialization: doc.specialization || '',
            phone: doc.phone || '', email: doc.email || '',
            license_number: doc.license_number || '', department: doc.department || '',
            available: doc.available ?? true
        } : { name: '', specialization: '', phone: '', email: '', license_number: '', department: '', available: true });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingDoctor) await doctorsApi.update(editingDoctor.id, formData);
            else await doctorsApi.create(formData);
            setShowModal(false);
            fetchDoctors();
        } catch (err) { alert('Error: ' + err.message); }
    };

    const handleDelete = async (id) => {
        if (window.confirm('Delete this doctor?')) {
            await doctorsApi.delete(id);
            fetchDoctors();
        }
    };

    if (loading) return <div className="loading">Loading...</div>;

    return (
        <div className="doctors-page">
            <div className="page-header">
                <h2>Medical Staff</h2>
                <button className="add-btn" onClick={() => openModal()}>+ Add Doctor</button>
            </div>
            <div className="doctors-grid">
                {doctors.map((d) => (
                    <div key={d.id} className="doctor-card">
                        <div className="doctor-avatar">👨‍⚕️</div>
                        <h3>Dr. {d.name}</h3>
                        <p>{d.specialization}</p>
                        <p>{d.email}</p>
                        <span className={`badge ${d.available ? 'available' : ''}`}>
                            {d.available ? 'Available' : 'Unavailable'}
                        </span>
                        <div className="actions">
                            <button onClick={() => openModal(d)}>Edit</button>
                            <button onClick={() => handleDelete(d.id)}>Delete</button>
                        </div>
                    </div>
                ))}
            </div>
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h2>{editingDoctor ? 'Edit' : 'Add'} Doctor</h2>
                        <form onSubmit={handleSubmit}>
                            <input name="name" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} placeholder="Name" required />
                            <input name="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="Email" required />
                            <input name="specialization" value={formData.specialization} onChange={e => setFormData({ ...formData, specialization: e.target.value })} placeholder="Specialization" required />
                            <input name="phone" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} placeholder="Phone" />
                            <input name="department" value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })} placeholder="Department" />
                            <label><input type="checkbox" checked={formData.available} onChange={e => setFormData({ ...formData, available: e.target.checked })} /> Available</label>
                            <div className="form-actions">
                                <button type="button" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit">{editingDoctor ? 'Update' : 'Create'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Doctors;
