from app.routes.patients import patients_bp
from app.routes.doctors import doctors_bp
from app.routes.appointments import appointments_bp
from app.routes.auth import auth_bp

__all__ = ['patients_bp', 'doctors_bp', 'appointments_bp', 'auth_bp']
