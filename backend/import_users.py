"""
Excel User Import Script for Keycloak

This script reads users from an Excel file and imports them into Keycloak
using the Keycloak Admin REST API.

Usage:
    python import_users.py [--file users.xlsx] [--keycloak-url http://localhost:8080]
"""

import os
import sys
import argparse
from openpyxl import load_workbook
from keycloak import KeycloakAdmin
from keycloak.exceptions import KeycloakError


# Configuration
KEYCLOAK_URL = os.environ.get('KEYCLOAK_URL', 'http://localhost:8080')
KEYCLOAK_REALM = os.environ.get('KEYCLOAK_REALM', 'hospital-realm')
KEYCLOAK_ADMIN_USER = os.environ.get('KEYCLOAK_ADMIN_USER', 'admin')
KEYCLOAK_ADMIN_PASSWORD = os.environ.get('KEYCLOAK_ADMIN_PASSWORD', 'admin123')


def connect_keycloak():
    """Connect to Keycloak Admin API."""
    try:
        keycloak_admin = KeycloakAdmin(
            server_url=KEYCLOAK_URL,
            username=KEYCLOAK_ADMIN_USER,
            password=KEYCLOAK_ADMIN_PASSWORD,
            realm_name='master',  # Connect to master realm first
            verify=True
        )
        
        # Switch to target realm
        keycloak_admin.realm_name = KEYCLOAK_REALM
        
        print(f"✅ Connected to Keycloak at {KEYCLOAK_URL}")
        return keycloak_admin
        
    except KeycloakError as e:
        print(f"❌ Failed to connect to Keycloak: {e}")
        sys.exit(1)


def create_realm_if_not_exists(keycloak_admin):
    """Create the hospital realm if it doesn't exist."""
    keycloak_admin.realm_name = 'master'
    
    try:
        realms = keycloak_admin.get_realms()
        realm_names = [r['realm'] for r in realms]
        
        if KEYCLOAK_REALM not in realm_names:
            print(f"Creating realm: {KEYCLOAK_REALM}")
            keycloak_admin.create_realm({
                'realm': KEYCLOAK_REALM,
                'enabled': True,
                'displayName': 'MedCare Hospital',
                'loginTheme': 'hospital-theme'
            })
            print(f"✅ Realm '{KEYCLOAK_REALM}' created")
        else:
            print(f"ℹ️ Realm '{KEYCLOAK_REALM}' already exists")
        
        keycloak_admin.realm_name = KEYCLOAK_REALM
        
    except KeycloakError as e:
        print(f"⚠️ Error checking/creating realm: {e}")


def create_roles_if_not_exist(keycloak_admin):
    """Create the required roles in the realm."""
    required_roles = ['admin', 'doctor', 'nurse']
    
    try:
        existing_roles = keycloak_admin.get_realm_roles()
        existing_role_names = [r['name'] for r in existing_roles]
        
        for role in required_roles:
            if role not in existing_role_names:
                keycloak_admin.create_realm_role({
                    'name': role,
                    'description': f'{role.capitalize()} role for hospital system'
                })
                print(f"✅ Role '{role}' created")
            else:
                print(f"ℹ️ Role '{role}' already exists")
                
    except KeycloakError as e:
        print(f"⚠️ Error creating roles: {e}")


def create_clients_if_not_exist(keycloak_admin):
    """Create frontend and backend clients."""
    
    # Frontend client (public, for browser-based auth)
    frontend_client = {
        'clientId': 'hospital-frontend',
        'name': 'Hospital Frontend',
        'enabled': True,
        'publicClient': True,
        'directAccessGrantsEnabled': True,
        'standardFlowEnabled': True,
        'implicitFlowEnabled': False,
        'redirectUris': [
            'http://localhost:5173/*',
            'http://localhost:3000/*'
        ],
        'webOrigins': [
            'http://localhost:5173',
            'http://localhost:3000'
        ],
        'protocol': 'openid-connect'
    }
    
    # Backend client (confidential, for token validation)
    backend_client = {
        'clientId': 'hospital-backend',
        'name': 'Hospital Backend',
        'enabled': True,
        'publicClient': False,
        'serviceAccountsEnabled': True,
        'directAccessGrantsEnabled': True,
        'protocol': 'openid-connect',
        'secret': 'hospital-backend-secret'
    }
    
    try:
        clients = keycloak_admin.get_clients()
        client_ids = [c['clientId'] for c in clients]
        
        if 'hospital-frontend' not in client_ids:
            keycloak_admin.create_client(frontend_client)
            print("✅ Frontend client created")
        else:
            print("ℹ️ Frontend client already exists")
        
        if 'hospital-backend' not in client_ids:
            keycloak_admin.create_client(backend_client)
            print("✅ Backend client created")
        else:
            print("ℹ️ Backend client already exists")
            
    except KeycloakError as e:
        print(f"⚠️ Error creating clients: {e}")


def read_users_from_file(file_path):
    """Read users from CSV or Excel file."""
    import csv
    
    users = []
    
    # Check if file is CSV or Excel
    if file_path.endswith('.csv'):
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                reader = csv.DictReader(f)
                for row in reader:
                    users.append({
                        'username': row.get('Username', '').strip(),
                        'email': row.get('Email', '').strip(),
                        'password': row.get('Password', '').strip(),
                        'role': row.get('Role', '').strip().lower(),
                        'firstName': row.get('FirstName', '').strip(),
                        'lastName': row.get('LastName', '').strip()
                    })
            print(f"📋 Found {len(users)} users in CSV file")
            return users
        except Exception as e:
            print(f"❌ Error reading CSV file: {e}")
            sys.exit(1)
    else:
        # Excel file
        try:
            wb = load_workbook(file_path)
            ws = wb.active
            
            headers = [cell.value.lower() if cell.value else '' for cell in ws[1]]
            
            username_idx = headers.index('username') if 'username' in headers else None
            email_idx = headers.index('email') if 'email' in headers else None
            password_idx = headers.index('password') if 'password' in headers else None
            role_idx = headers.index('role') if 'role' in headers else None
            firstname_idx = headers.index('firstname') if 'firstname' in headers else None
            lastname_idx = headers.index('lastname') if 'lastname' in headers else None
            
            if username_idx is None or email_idx is None or password_idx is None or role_idx is None:
                print("❌ File must have columns: Username, Email, Password, Role")
                sys.exit(1)
            
            for row in ws.iter_rows(min_row=2, values_only=True):
                if row[username_idx]:
                    users.append({
                        'username': str(row[username_idx]).strip(),
                        'email': str(row[email_idx]).strip(),
                        'password': str(row[password_idx]).strip(),
                        'role': str(row[role_idx]).strip().lower(),
                        'firstName': str(row[firstname_idx]).strip() if firstname_idx and row[firstname_idx] else '',
                        'lastName': str(row[lastname_idx]).strip() if lastname_idx and row[lastname_idx] else ''
                    })
            
            print(f"📋 Found {len(users)} users in Excel file")
            return users
            
        except Exception as e:
            print(f"❌ Error reading Excel file: {e}")
            sys.exit(1)


def import_users(keycloak_admin, users):
    """Import users into Keycloak."""
    success_count = 0
    error_count = 0
    
    for user in users:
        try:
            # Check if user already exists
            existing = keycloak_admin.get_users({'username': user['username']})
            
            if existing:
                print(f"ℹ️ User '{user['username']}' already exists, skipping...")
                continue
            
            # Create user
            user_data = {
                'username': user['username'],
                'email': user['email'],
                'emailVerified': True,
                'enabled': True,
                'firstName': user.get('firstName', ''),
                'lastName': user.get('lastName', ''),
                'credentials': [{
                    'type': 'password',
                    'value': user['password'],
                    'temporary': False
                }]
            }
            
            user_id = keycloak_admin.create_user(user_data)
            
            # Assign role to user
            role = keycloak_admin.get_realm_role(user['role'])
            keycloak_admin.assign_realm_roles(user_id, [role])
            
            print(f"✅ Created user '{user['username']}' with role '{user['role']}'")
            success_count += 1
            
        except KeycloakError as e:
            print(f"❌ Failed to create user '{user['username']}': {e}")
            error_count += 1
    
    print(f"\n📊 Import complete: {success_count} succeeded, {error_count} failed")


def main():
    global KEYCLOAK_URL
    
    parser = argparse.ArgumentParser(description='Import users from Excel to Keycloak')
    parser.add_argument('--file', default='users.csv', help='Path to CSV/Excel file')
    parser.add_argument('--keycloak-url', default=KEYCLOAK_URL, help='Keycloak server URL')
    args = parser.parse_args()
    
    KEYCLOAK_URL = args.keycloak_url
    
    print("=" * 50)
    print("🏥 Hospital Management System - User Import")
    print("=" * 50)
    
    # Connect to Keycloak
    keycloak_admin = connect_keycloak()
    
    # Setup realm, roles, and clients
    print("\n📦 Setting up Keycloak configuration...")
    create_realm_if_not_exists(keycloak_admin)
    create_roles_if_not_exist(keycloak_admin)
    create_clients_if_not_exist(keycloak_admin)
    
    # Read and import users
    print(f"\n📥 Importing users from {args.file}...")
    users = read_users_from_file(args.file)
    import_users(keycloak_admin, users)
    
    print("\n✨ Done!")


if __name__ == '__main__':
    main()
