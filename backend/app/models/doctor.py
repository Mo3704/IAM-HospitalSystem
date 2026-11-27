from datetime import datetime
from app import db


class Doctor(db.Model):
    """Doctor model representing hospital doctors."""
    
    __tablename__ = 'doctors'
    
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    specialization = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=True)
    email = db.Column(db.String(100), unique=True, nullable=False)
    license_number = db.Column(db.String(50), nullable=True)
    department = db.Column(db.String(100), nullable=True)
    keycloak_id = db.Column(db.String(100), nullable=True)  # Link to Keycloak user
    available = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationship with appointments
    appointments = db.relationship('Appointment', backref='doctor', lazy=True, cascade='all, delete-orphan')
    
    def to_dict(self):
        """Convert doctor to dictionary."""
        return {
            'id': self.id,
            'name': self.name,
            'specialization': self.specialization,
            'phone': self.phone,
            'email': self.email,
            'license_number': self.license_number,
            'department': self.department,
            'keycloak_id': self.keycloak_id,
            'available': self.available,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
    
    def __repr__(self):
        return f'<Doctor {self.name} - {self.specialization}>'
