from functools import wraps
from flask import request, jsonify, g, current_app
import jwt
import requests
from jwt import PyJWKClient


class AuthMiddleware:
    """Middleware for JWT token validation and role-based access control."""
    
    _jwks_client = None
    _public_key = None
    
    @classmethod
    def get_jwks_client(cls):
        """Get or create JWKS client for token validation."""
        if cls._jwks_client is None:
            jwks_url = f"{current_app.config['KEYCLOAK_SERVER_URL']}/realms/{current_app.config['KEYCLOAK_REALM']}/protocol/openid-connect/certs"
            cls._jwks_client = PyJWKClient(jwks_url)
        return cls._jwks_client
    
    @classmethod
    def validate_token(cls, token):
        """
        Validate JWT token from Keycloak.
        Returns decoded token payload if valid, raises exception otherwise.
        """
        try:
            # Get signing key from JWKS
            jwks_client = cls.get_jwks_client()
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            
            # Decode and validate token
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=[current_app.config['JWT_ALGORITHM']],
                issuer=current_app.config['JWT_ISSUER'],
                options={
                    'verify_signature': True,
                    'verify_exp': True,
                    'verify_iss': True,
                    'verify_aud': False  # Audience verification is optional
                }
            )
            
            return payload
            
        except jwt.ExpiredSignatureError:
            raise AuthError('Token has expired', 401)
        except jwt.InvalidIssuerError:
            raise AuthError('Invalid token issuer', 401)
        except jwt.InvalidSignatureError:
            raise AuthError('Invalid token signature', 401)
        except jwt.DecodeError:
            raise AuthError('Invalid token format', 401)
        except Exception as e:
            raise AuthError(f'Token validation failed: {str(e)}', 401)
    
    @classmethod
    def extract_roles(cls, token_payload):
        """Extract roles from token payload."""
        roles = set()
        
        # Realm roles
        realm_access = token_payload.get('realm_access', {})
        roles.update(realm_access.get('roles', []))
        
        # Resource roles (client-specific)
        resource_access = token_payload.get('resource_access', {})
        for client, access in resource_access.items():
            roles.update(access.get('roles', []))
        
        return list(roles)
    
    @classmethod
    def extract_user_info(cls, token_payload):
        """Extract user information from token payload."""
        return {
            'sub': token_payload.get('sub'),
            'username': token_payload.get('preferred_username'),
            'email': token_payload.get('email'),
            'name': token_payload.get('name'),
            'given_name': token_payload.get('given_name'),
            'family_name': token_payload.get('family_name'),
            'roles': cls.extract_roles(token_payload)
        }


class AuthError(Exception):
    """Custom exception for authentication errors."""
    
    def __init__(self, message, status_code):
        self.message = message
        self.status_code = status_code
        super().__init__(self.message)


def token_required(f):
    """
    Decorator to require valid JWT token for endpoint access.
    Adds user info to flask.g for use in route handlers.
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        # Get token from Authorization header
        auth_header = request.headers.get('Authorization', '')
        
        if not auth_header:
            return jsonify({'error': 'Authorization header is missing'}), 401
        
        parts = auth_header.split()
        
        if len(parts) != 2 or parts[0].lower() != 'bearer':
            return jsonify({'error': 'Invalid Authorization header format. Expected: Bearer <token>'}), 401
        
        token = parts[1]
        
        try:
            # Validate token and extract user info
            payload = AuthMiddleware.validate_token(token)
            g.user = AuthMiddleware.extract_user_info(payload)
            g.token_payload = payload
            
        except AuthError as e:
            return jsonify({'error': e.message}), e.status_code
        except Exception as e:
            return jsonify({'error': f'Authentication failed: {str(e)}'}), 401
        
        return f(*args, **kwargs)
    
    return decorated


def roles_required(*required_roles):
    """
    Decorator to require specific roles for endpoint access.
    Must be used after @token_required decorator.
    
    Usage:
        @token_required
        @roles_required('admin', 'doctor')
        def my_endpoint():
            pass
    """
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            if not hasattr(g, 'user') or g.user is None:
                return jsonify({'error': 'Authentication required'}), 401
            
            user_roles = set(g.user.get('roles', []))
            allowed_roles = set(required_roles)
            
            # Check if user has any of the required roles
            if not user_roles.intersection(allowed_roles):
                return jsonify({
                    'error': 'Access denied. Insufficient permissions.',
                    'required_roles': list(required_roles),
                    'user_roles': list(user_roles)
                }), 403
            
            return f(*args, **kwargs)
        
        return decorated
    return decorator


def admin_required(f):
    """Shorthand decorator for admin-only endpoints."""
    @wraps(f)
    @token_required
    @roles_required('admin')
    def decorated(*args, **kwargs):
        return f(*args, **kwargs)
    return decorated


def doctor_required(f):
    """Shorthand decorator for doctor and admin access."""
    @wraps(f)
    @token_required
    @roles_required('doctor', 'admin')
    def decorated(*args, **kwargs):
        return f(*args, **kwargs)
    return decorated


def staff_required(f):
    """Shorthand decorator for any staff member (doctor, nurse, admin)."""
    @wraps(f)
    @token_required
    @roles_required('doctor', 'nurse', 'admin')
    def decorated(*args, **kwargs):
        return f(*args, **kwargs)
    return decorated
