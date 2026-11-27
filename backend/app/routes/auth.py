from flask import Blueprint, jsonify, request, g, current_app
from app.middleware.auth import token_required
import requests

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/me', methods=['GET'])
@token_required
def get_current_user():
    """
    Get current authenticated user information.
    Returns user info extracted from JWT token.
    """
    return jsonify({
        'user': g.user,
        'message': 'User authenticated successfully'
    }), 200


@auth_bp.route('/verify', methods=['GET'])
@token_required
def verify_token():
    """
    Verify if the current token is valid.
    Returns 200 if valid, 401 if invalid.
    """
    return jsonify({
        'valid': True,
        'user': g.user
    }), 200


@auth_bp.route('/keycloak-config', methods=['GET'])
def get_keycloak_config():
    """
    Get Keycloak configuration for frontend.
    This endpoint is public (no authentication required).
    """
    return jsonify({
        'url': current_app.config['KEYCLOAK_SERVER_URL'],
        'realm': current_app.config['KEYCLOAK_REALM'],
        'clientId': 'hospital-frontend'
    }), 200


@auth_bp.route('/logout', methods=['POST'])
@token_required
def logout():
    """
    Logout user by invalidating the session in Keycloak.
    Note: Frontend should also clear local storage/cookies.
    """
    try:
        # Get refresh token from request body if provided
        data = request.get_json() or {}
        refresh_token = data.get('refresh_token')
        
        if refresh_token:
            # Invalidate the token in Keycloak
            logout_url = f"{current_app.config['KEYCLOAK_SERVER_URL']}/realms/{current_app.config['KEYCLOAK_REALM']}/protocol/openid-connect/logout"
            
            response = requests.post(
                logout_url,
                data={
                    'client_id': 'hospital-frontend',
                    'refresh_token': refresh_token
                }
            )
            
            if response.status_code != 204:
                # Log the error but don't fail - token might already be invalid
                pass
        
        return jsonify({
            'message': 'Logged out successfully'
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@auth_bp.route('/roles', methods=['GET'])
@token_required
def get_user_roles():
    """
    Get roles of the current authenticated user.
    """
    return jsonify({
        'roles': g.user.get('roles', []),
        'username': g.user.get('username')
    }), 200
