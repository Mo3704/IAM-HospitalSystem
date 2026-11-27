from flask import Blueprint, jsonify, request, g
from app import db
from app.models.appointment import Appointment
from app.models.patient import Patient
from app.models.doctor import Doctor
from app.middleware.auth import token_required, roles_required
from datetime import datetime

appointments_bp = Blueprint('appointments', __name__)


@appointments_bp.route('', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def get_appointments():
    """
    Get all appointments.
    Doctors only see their own appointments.
    Admin and Nurse see all appointments.
    """
    try:
        # Optional filters
        status = request.args.get('status')
        doctor_id = request.args.get('doctor_id')
        patient_id = request.args.get('patient_id')
        date = request.args.get('date')
        
        query = Appointment.query
        
        # If user is a doctor (not admin), only show their appointments
        user_roles = g.user.get('roles', [])
        if 'doctor' in user_roles and 'admin' not in user_roles:
            # Find the doctor record by keycloak_id (sub)
            keycloak_id = g.user.get('sub')
            doctor = Doctor.query.filter_by(keycloak_id=keycloak_id).first()
            if doctor:
                query = query.filter_by(doctor_id=doctor.id)
            else:
                # Doctor not linked, return empty
                return jsonify({'appointments': [], 'total': 0}), 200
        
        if status:
            query = query.filter_by(status=status)
        if doctor_id:
            query = query.filter_by(doctor_id=doctor_id)
        if patient_id:
            query = query.filter_by(patient_id=patient_id)
        if date:
            try:
                filter_date = datetime.strptime(date, '%Y-%m-%d').date()
                query = query.filter(db.func.date(Appointment.appointment_date) == filter_date)
            except ValueError:
                pass
        
        appointments = query.order_by(Appointment.appointment_date.desc()).all()
        
        return jsonify({
            'appointments': [apt.to_dict() for apt in appointments],
            'total': len(appointments)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@appointments_bp.route('/<int:appointment_id>', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def get_appointment(appointment_id):
    """
    Get a specific appointment by ID.
    Accessible by: doctor, nurse, admin (Read access)
    """
    try:
        appointment = Appointment.query.get(appointment_id)
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        return jsonify(appointment.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@appointments_bp.route('', methods=['POST'])
@token_required
@roles_required('doctor', 'admin')
def create_appointment():
    """
    Create a new appointment.
    Doctors are auto-assigned to their own appointments.
    Admin can assign any doctor.
    """
    try:
        data = request.get_json()
        
        # Check if user is a doctor (not admin)
        user_roles = g.user.get('roles', [])
        is_doctor_only = 'doctor' in user_roles and 'admin' not in user_roles
        
        # For doctors, auto-assign themselves
        if is_doctor_only:
            keycloak_id = g.user.get('sub')
            doctor = Doctor.query.filter_by(keycloak_id=keycloak_id).first()
            if not doctor:
                return jsonify({'error': 'Doctor profile not linked to your account'}), 400
            data['doctor_id'] = doctor.id
        
        # Validate required fields
        required_fields = ['patient_id', 'appointment_date']
        if not is_doctor_only:
            required_fields.append('doctor_id')  # Admin must specify doctor
            
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Verify patient exists
        patient = Patient.query.get(data['patient_id'])
        if not patient:
            return jsonify({'error': 'Patient not found'}), 404
        
        # Verify doctor exists
        doctor = Doctor.query.get(data['doctor_id'])
        if not doctor:
            return jsonify({'error': 'Doctor not found'}), 404
        
        # Parse appointment date
        try:
            appointment_date = datetime.fromisoformat(data['appointment_date'].replace('Z', '+00:00'))
        except ValueError:
            try:
                appointment_date = datetime.strptime(data['appointment_date'], '%Y-%m-%d %H:%M')
            except ValueError:
                return jsonify({'error': 'Invalid date format. Use ISO format or YYYY-MM-DD HH:MM'}), 400
        
        # Validate status if provided
        status = data.get('status', Appointment.STATUS_SCHEDULED)
        if status not in Appointment.VALID_STATUSES:
            return jsonify({'error': f'Invalid status. Must be one of: {Appointment.VALID_STATUSES}'}), 400
        
        # Create appointment
        appointment = Appointment(
            patient_id=data['patient_id'],
            doctor_id=data['doctor_id'],
            appointment_date=appointment_date,
            status=status,
            reason=data.get('reason'),
            notes=data.get('notes')
        )
        
        db.session.add(appointment)
        db.session.commit()
        
        return jsonify({
            'message': 'Appointment created successfully',
            'appointment': appointment.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@appointments_bp.route('/<int:appointment_id>', methods=['PUT'])
@token_required
@roles_required('doctor', 'admin')
def update_appointment(appointment_id):
    """
    Update an existing appointment.
    Accessible by: doctor, admin (Update access)
    """
    try:
        appointment = Appointment.query.get(appointment_id)
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        
        data = request.get_json()
        
        # Update fields if provided
        if 'patient_id' in data:
            patient = Patient.query.get(data['patient_id'])
            if not patient:
                return jsonify({'error': 'Patient not found'}), 404
            appointment.patient_id = data['patient_id']
        
        if 'doctor_id' in data:
            doctor = Doctor.query.get(data['doctor_id'])
            if not doctor:
                return jsonify({'error': 'Doctor not found'}), 404
            appointment.doctor_id = data['doctor_id']
        
        if 'appointment_date' in data:
            try:
                appointment.appointment_date = datetime.fromisoformat(data['appointment_date'].replace('Z', '+00:00'))
            except ValueError:
                try:
                    appointment.appointment_date = datetime.strptime(data['appointment_date'], '%Y-%m-%d %H:%M')
                except ValueError:
                    return jsonify({'error': 'Invalid date format'}), 400
        
        if 'status' in data:
            if data['status'] not in Appointment.VALID_STATUSES:
                return jsonify({'error': f'Invalid status. Must be one of: {Appointment.VALID_STATUSES}'}), 400
            appointment.status = data['status']
        
        if 'reason' in data:
            appointment.reason = data['reason']
        if 'notes' in data:
            appointment.notes = data['notes']
        if 'diagnosis' in data:
            appointment.diagnosis = data['diagnosis']
        if 'prescription' in data:
            appointment.prescription = data['prescription']
        
        db.session.commit()
        
        return jsonify({
            'message': 'Appointment updated successfully',
            'appointment': appointment.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@appointments_bp.route('/<int:appointment_id>', methods=['DELETE'])
@token_required
@roles_required('admin')
def delete_appointment(appointment_id):
    """
    Delete an appointment.
    Accessible by: admin only (Delete access)
    """
    try:
        appointment = Appointment.query.get(appointment_id)
        if not appointment:
            return jsonify({'error': 'Appointment not found'}), 404
        
        db.session.delete(appointment)
        db.session.commit()
        
        return jsonify({
            'message': 'Appointment deleted successfully',
            'appointment_id': appointment_id
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@appointments_bp.route('/today', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def get_today_appointments():
    """
    Get today's appointments.
    Accessible by: doctor, nurse, admin
    """
    try:
        today = datetime.now().date()
        appointments = Appointment.query.filter(
            db.func.date(Appointment.appointment_date) == today
        ).order_by(Appointment.appointment_date).all()
        
        return jsonify({
            'appointments': [apt.to_dict() for apt in appointments],
            'total': len(appointments),
            'date': today.isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@appointments_bp.route('/upcoming', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def get_upcoming_appointments():
    """
    Get upcoming appointments (from now onwards).
    Accessible by: doctor, nurse, admin
    """
    try:
        now = datetime.now()
        appointments = Appointment.query.filter(
            Appointment.appointment_date >= now,
            Appointment.status == Appointment.STATUS_SCHEDULED
        ).order_by(Appointment.appointment_date).limit(20).all()
        
        return jsonify({
            'appointments': [apt.to_dict() for apt in appointments],
            'total': len(appointments)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
