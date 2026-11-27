from flask import Blueprint, jsonify, request, g
from app import db
from app.models.doctor import Doctor
from app.middleware.auth import token_required, roles_required

doctors_bp = Blueprint('doctors', __name__)


@doctors_bp.route('', methods=['GET'])
@token_required
@roles_required('admin')
def get_doctors():
    """
    Get all doctors.
    Accessible by: admin only
    """
    try:
        doctors = Doctor.query.order_by(Doctor.name).all()
        return jsonify({
            'doctors': [doctor.to_dict() for doctor in doctors],
            'total': len(doctors)
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@doctors_bp.route('/available', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def get_available_doctors():
    """
    Get list of available doctors (for appointment scheduling).
    Accessible by: doctor, nurse, admin
    """
    try:
        doctors = Doctor.query.filter_by(available=True).order_by(Doctor.name).all()
        return jsonify({
            'doctors': [{'id': d.id, 'name': d.name, 'specialization': d.specialization} for d in doctors],
            'total': len(doctors)
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@doctors_bp.route('/<int:doctor_id>', methods=['GET'])
@token_required
@roles_required('admin')
def get_doctor(doctor_id):
    """
    Get a specific doctor by ID.
    Accessible by: admin only
    """
    try:
        doctor = Doctor.query.get(doctor_id)
        if not doctor:
            return jsonify({'error': 'Doctor not found'}), 404
        return jsonify(doctor.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@doctors_bp.route('', methods=['POST'])
@token_required
@roles_required('admin')
def create_doctor():
    """
    Create a new doctor.
    Accessible by: admin only
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'specialization', 'email']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Check for duplicate email
        existing = Doctor.query.filter_by(email=data['email']).first()
        if existing:
            return jsonify({'error': 'A doctor with this email already exists'}), 400
        
        # Create doctor
        doctor = Doctor(
            name=data['name'],
            specialization=data['specialization'],
            phone=data.get('phone'),
            email=data['email'],
            license_number=data.get('license_number'),
            department=data.get('department'),
            keycloak_id=data.get('keycloak_id'),
            available=data.get('available', True)
        )
        
        db.session.add(doctor)
        db.session.commit()
        
        return jsonify({
            'message': 'Doctor created successfully',
            'doctor': doctor.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@doctors_bp.route('/<int:doctor_id>', methods=['PUT'])
@token_required
@roles_required('admin')
def update_doctor(doctor_id):
    """
    Update an existing doctor.
    Accessible by: admin only
    """
    try:
        doctor = Doctor.query.get(doctor_id)
        if not doctor:
            return jsonify({'error': 'Doctor not found'}), 404
        
        data = request.get_json()
        
        # Update fields if provided
        if 'name' in data:
            doctor.name = data['name']
        if 'specialization' in data:
            doctor.specialization = data['specialization']
        if 'phone' in data:
            doctor.phone = data['phone']
        if 'email' in data:
            # Check for duplicate email
            existing = Doctor.query.filter(
                Doctor.email == data['email'],
                Doctor.id != doctor_id
            ).first()
            if existing:
                return jsonify({'error': 'A doctor with this email already exists'}), 400
            doctor.email = data['email']
        if 'license_number' in data:
            doctor.license_number = data['license_number']
        if 'department' in data:
            doctor.department = data['department']
        if 'keycloak_id' in data:
            doctor.keycloak_id = data['keycloak_id']
        if 'available' in data:
            doctor.available = data['available']
        
        db.session.commit()
        
        return jsonify({
            'message': 'Doctor updated successfully',
            'doctor': doctor.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@doctors_bp.route('/<int:doctor_id>', methods=['DELETE'])
@token_required
@roles_required('admin')
def delete_doctor(doctor_id):
    """
    Delete a doctor.
    Accessible by: admin only
    """
    try:
        doctor = Doctor.query.get(doctor_id)
        if not doctor:
            return jsonify({'error': 'Doctor not found'}), 404
        
        db.session.delete(doctor)
        db.session.commit()
        
        return jsonify({
            'message': 'Doctor deleted successfully',
            'doctor_id': doctor_id
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@doctors_bp.route('/by-specialization/<specialization>', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def get_doctors_by_specialization(specialization):
    """
    Get doctors by specialization.
    Accessible by: doctor, nurse, admin
    """
    try:
        doctors = Doctor.query.filter(
            Doctor.specialization.ilike(f'%{specialization}%'),
            Doctor.available == True
        ).all()
        
        return jsonify({
            'doctors': [{'id': d.id, 'name': d.name, 'specialization': d.specialization} for d in doctors],
            'total': len(doctors),
            'specialization': specialization
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
