from flask import Blueprint, jsonify, request, g
from app import db
from app.models.patient import Patient
from app.middleware.auth import token_required, roles_required
from datetime import datetime

patients_bp = Blueprint('patients', __name__)


@patients_bp.route('', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def get_patients():
    """
    Get all patients.
    Accessible by: doctor, nurse, admin (Read access)
    """
    try:
        patients = Patient.query.order_by(Patient.created_at.desc()).all()
        return jsonify({
            'patients': [patient.to_dict() for patient in patients],
            'total': len(patients)
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@patients_bp.route('/<int:patient_id>', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def get_patient(patient_id):
    """
    Get a specific patient by ID.
    Accessible by: doctor, nurse, admin (Read access)
    """
    try:
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient not found'}), 404
        return jsonify(patient.to_dict()), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@patients_bp.route('', methods=['POST'])
@token_required
@roles_required('admin')
def create_patient():
    """
    Create a new patient.
    Accessible by: admin only (Create access)
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'date_of_birth', 'gender']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        # Parse date
        try:
            dob = datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date()
        except ValueError:
            return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
        
        # Validate gender
        valid_genders = ['male', 'female', 'other']
        if data['gender'].lower() not in valid_genders:
            return jsonify({'error': f'Invalid gender. Must be one of: {valid_genders}'}), 400
        
        # Create patient
        patient = Patient(
            name=data['name'],
            date_of_birth=dob,
            gender=data['gender'].lower(),
            phone=data.get('phone'),
            email=data.get('email'),
            address=data.get('address'),
            blood_type=data.get('blood_type'),
            medical_history=data.get('medical_history'),
            emergency_contact=data.get('emergency_contact'),
            emergency_phone=data.get('emergency_phone')
        )
        
        db.session.add(patient)
        db.session.commit()
        
        return jsonify({
            'message': 'Patient created successfully',
            'patient': patient.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@patients_bp.route('/<int:patient_id>', methods=['PUT'])
@token_required
@roles_required('admin')
def update_patient(patient_id):
    """
    Update an existing patient.
    Accessible by: admin only (Update access)
    """
    try:
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient not found'}), 404
        
        data = request.get_json()
        
        # Update fields if provided
        if 'name' in data:
            patient.name = data['name']
        
        if 'date_of_birth' in data:
            try:
                patient.date_of_birth = datetime.strptime(data['date_of_birth'], '%Y-%m-%d').date()
            except ValueError:
                return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
        
        if 'gender' in data:
            valid_genders = ['male', 'female', 'other']
            if data['gender'].lower() not in valid_genders:
                return jsonify({'error': f'Invalid gender. Must be one of: {valid_genders}'}), 400
            patient.gender = data['gender'].lower()
        
        if 'phone' in data:
            patient.phone = data['phone']
        if 'email' in data:
            patient.email = data['email']
        if 'address' in data:
            patient.address = data['address']
        if 'blood_type' in data:
            patient.blood_type = data['blood_type']
        if 'medical_history' in data:
            patient.medical_history = data['medical_history']
        if 'emergency_contact' in data:
            patient.emergency_contact = data['emergency_contact']
        if 'emergency_phone' in data:
            patient.emergency_phone = data['emergency_phone']
        
        db.session.commit()
        
        return jsonify({
            'message': 'Patient updated successfully',
            'patient': patient.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@patients_bp.route('/<int:patient_id>', methods=['DELETE'])
@token_required
@roles_required('admin')
def delete_patient(patient_id):
    """
    Delete a patient.
    Accessible by: admin only (Delete access)
    """
    try:
        patient = Patient.query.get(patient_id)
        if not patient:
            return jsonify({'error': 'Patient not found'}), 404
        
        db.session.delete(patient)
        db.session.commit()
        
        return jsonify({
            'message': 'Patient deleted successfully',
            'patient_id': patient_id
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@patients_bp.route('/search', methods=['GET'])
@token_required
@roles_required('doctor', 'nurse', 'admin')
def search_patients():
    """
    Search patients by name or email.
    Accessible by: doctor, nurse, admin
    """
    try:
        query = request.args.get('q', '')
        if not query:
            return jsonify({'error': 'Search query is required'}), 400
        
        patients = Patient.query.filter(
            db.or_(
                Patient.name.ilike(f'%{query}%'),
                Patient.email.ilike(f'%{query}%'),
                Patient.phone.ilike(f'%{query}%')
            )
        ).all()
        
        return jsonify({
            'patients': [patient.to_dict() for patient in patients],
            'total': len(patients),
            'query': query
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
