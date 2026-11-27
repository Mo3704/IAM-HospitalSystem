# 🔍 Feature Implementation Guide

This guide shows **exactly where each feature is implemented** in the codebase for discussion/defense purposes.

---

## 1️⃣ Secure Login using Keycloak ✅

### Key Files:
| File | Purpose |
|------|---------|
| `frontend/src/services/keycloak.js` | Keycloak JS Adapter configuration |
| `frontend/src/context/AuthContext.jsx` | User state and token management |
| `docker-compose.yml` | Keycloak server container |

### Key Code:
```javascript
// frontend/src/services/keycloak.js
import Keycloak from 'keycloak-js';

const keycloak = new Keycloak({
    url: 'http://localhost:8080',
    realm: 'hospital-realm',
    clientId: 'hospital-frontend'
});

export default keycloak;
```

### Discussion Points:
- Keycloak is an OpenID Connect Provider
- Provides SSO (Single Sign-On) capabilities
- Token auto-refresh mechanism

---

## 2️⃣ Token-based API Protection ✅

### Key Files:
| File | Purpose |
|------|---------|
| `backend/auth.py` | JWT Token verification |
| `frontend/src/services/api.js` | Adding Token to every request |
| `backend/config.py` | Keycloak configuration |

### Key Code:
```python
# backend/auth.py
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = request.headers.get('Authorization')
        if not token:
            return jsonify({'message': 'Token is missing!'}), 401
        
        try:
            # Verify JWT with Keycloak public key
            decoded = jwt.decode(token.split()[1], 
                                 options={"verify_signature": True},
                                 algorithms=["RS256"])
        except:
            return jsonify({'message': 'Token is invalid!'}), 401
        
        return f(*args, **kwargs)
    return decorated
```

```javascript
// frontend/src/services/api.js
api.interceptors.request.use((config) => {
    const token = keycloak.token;
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});
```

### Points:
- Every API request requires a JWT Token
- Token is verified in the Backend using Keycloak's public key
- Uses RS256 Algorithm (Public/Private Key encryption)

---

## 3️⃣ Role-based API Authorization ✅

### Key Files:
| File | Purpose |
|------|---------|
| `backend/auth.py` | Role-checking decorators |
| `backend/routes/patients.py` | RBAC implementation |
| `frontend/src/hooks/useAuth.js` | Frontend role checking |

### Key Code:
```python
# backend/auth.py
def role_required(required_role):
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            roles = get_user_roles()  # Extracted from Token
            if required_role not in roles:
                return jsonify({'message': 'Access denied!'}), 403
            return f(*args, **kwargs)
        return decorated
    return decorator
```

```python
# backend/routes/patients.py
@patients_bp.route('/', methods=['POST'])
@token_required
@role_required('admin')  # Only Admin can add patients
def create_patient():
    # ...
```

### Role Permissions Matrix:
| Role | Patients | Appointments | Doctors |
|------|----------|--------------|---------|
| Admin | Full CRUD | Full CRUD | Full CRUD |
| Doctor | View Only | Manage Own | View Only |
| Nurse | View Only | View Only | ❌ |

---

## 4️⃣ Database CRUD Operations ✅

### Key Files:
| File | Purpose |
|------|---------|
| `backend/models.py` | Database model definitions |
| `backend/routes/patients.py` | Patients CRUD |
| `backend/routes/appointments.py` | Appointments CRUD |
| `backend/routes/doctors.py` | Doctors CRUD |

### Key Code:
```python
# backend/models.py
class Patient(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    date_of_birth = db.Column(db.Date)
    gender = db.Column(db.String(10))
    phone = db.Column(db.String(20))
    email = db.Column(db.String(100))
    blood_type = db.Column(db.String(5))
    address = db.Column(db.Text)
    medical_history = db.Column(db.Text)
```

```python
# backend/routes/patients.py
# CREATE
@patients_bp.route('/', methods=['POST'])
def create_patient():
    patient = Patient(**data)
    db.session.add(patient)
    db.session.commit()
    return jsonify(patient.to_dict()), 201

# READ
@patients_bp.route('/', methods=['GET'])
def get_patients():
    patients = Patient.query.all()
    return jsonify([p.to_dict() for p in patients]), 200

# UPDATE
@patients_bp.route('/<int:id>', methods=['PUT'])
def update_patient(id):
    patient = Patient.query.get_or_404(id)
    # update fields...
    db.session.commit()
    return jsonify(patient.to_dict()), 200

# DELETE
@patients_bp.route('/<int:id>', methods=['DELETE'])
def delete_patient(id):
    patient = Patient.query.get_or_404(id)
    db.session.delete(patient)
    db.session.commit()
    return '', 204
```

---

## 5️⃣ User Import (CSV) ⚠️

### Key Files:
| File | Purpose |
|------|---------|
| `backend/import_users.py` | Import users from CSV |
| `backend/users.csv` | User data file |

### Key Code:
```python
# backend/import_users.py
import csv
import requests

def import_users_to_keycloak():
    with open('users.csv', 'r') as file:
        reader = csv.DictReader(file)
        for row in reader:
            user_data = {
                'username': row['username'],
                'email': row['email'],
                'firstName': row['first_name'],
                'lastName': row['last_name'],
                'enabled': True,
                'credentials': [{'type': 'password', 'value': row['password']}]
            }
            # Create user in Keycloak via Admin API
            requests.post(keycloak_url, json=user_data, headers=headers)
```

### Note:
> Currently uses **CSV** format. For Excel support, add `openpyxl` library.

---

## 6️⃣ Custom Keycloak Login Page ✅

### Key Files:
| File | Purpose |
|------|---------|
| `keycloak/themes/hospital-theme/login/theme.properties` | Theme configuration |
| `keycloak/themes/hospital-theme/login/resources/css/login.css` | Login page styling |
| `keycloak/themes/hospital-theme/login/messages/messages_en.properties` | Custom text |

### Key Code:
```css
/* keycloak/themes/hospital-theme/login/resources/css/login.css */
body {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
    font-family: 'Outfit', sans-serif;
}

.login-pf-page .card-pf {
    background: rgba(30, 41, 59, 0.9);
    backdrop-filter: blur(20px);
    border-radius: 24px;
    border: 1px solid rgba(255, 255, 255, 0.1);
}
```

### Points:
- Keycloak supports custom themes
- Theme located in `/opt/keycloak/themes/`
- Uses FreeMarker Templates

---

## 7️⃣ Secure Frontend-Backend Communication ✅

### Key Files:
| File | Purpose |
|------|---------|
| `frontend/src/services/api.js` | Axios instance with interceptors |
| `backend/app.py` | CORS configuration |

### Key Code:
```javascript
// frontend/src/services/api.js
const api = axios.create({
    baseURL: 'http://localhost:5000/api'
});

// Auto-add token to every request
api.interceptors.request.use((config) => {
    config.headers.Authorization = `Bearer ${keycloak.token}`;
    return config;
});

// Auto-refresh token if expired
api.interceptors.response.use(
    response => response,
    async error => {
        if (error.response?.status === 401) {
            await keycloak.updateToken(30);
            // Retry request with new token
        }
        return Promise.reject(error);
    }
);
```

```python
# backend/app.py
from flask_cors import CORS

CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:5173"],
        "methods": ["GET", "POST", "PUT", "DELETE"],
        "allow_headers": ["Authorization", "Content-Type"]
    }
})
```

---

## 8️⃣ Correct HTTP Status Codes ✅

### Key Files:
| File | Purpose |
|------|---------|
| `backend/routes/*.py` | All route handlers |

### Status Codes Used:
| Code | Meaning | Usage |
|------|---------|-------|
| `200` | OK - Success | GET, PUT |
| `201` | Created | POST |
| `204` | No Content | DELETE |
| `400` | Bad Request | Validation Error |
| `401` | Unauthorized | Missing/Invalid Token |
| `403` | Forbidden | Wrong Role |
| `404` | Not Found | Invalid ID |
| `500` | Server Error | Database Error |

### Key Code:
```python
# backend/routes/patients.py
@patients_bp.route('/<int:id>', methods=['GET'])
def get_patient(id):
    patient = Patient.query.get(id)
    if not patient:
        return jsonify({'error': 'Patient not found'}), 404  # ← 404
    return jsonify(patient.to_dict()), 200  # ← 200

@patients_bp.route('/', methods=['POST'])
def create_patient():
    if not data.get('name'):
        return jsonify({'error': 'Name is required'}), 400  # ← 400
    
    patient = Patient(**data)
    db.session.add(patient)
    db.session.commit()
    return jsonify(patient.to_dict()), 201  # ← 201

@patients_bp.route('/<int:id>', methods=['DELETE'])
def delete_patient(id):
    patient = Patient.query.get_or_404(id)
    db.session.delete(patient)
    db.session.commit()
    return '', 204  # ← 204
```

---

## 📁 Complete Project Structure

```
hospital-management/
├── backend/
│   ├── app.py              ← Main Flask app
│   ├── auth.py             ← JWT & RBAC
│   ├── config.py           ← Keycloak settings
│   ├── models.py           ← Database models
│   ├── import_users.py     ← CSV import
│   └── routes/
│       ├── patients.py     ← Patients CRUD
│       ├── appointments.py ← Appointments CRUD
│       ├── doctors.py      ← Doctors CRUD
│       └── auth.py         ← Auth endpoints
│
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   │   ├── keycloak.js ← Keycloak setup
│   │   │   └── api.js      ← Axios + interceptors
│   │   ├── context/
│   │   │   └── AuthContext.jsx ← Auth state
│   │   ├── hooks/
│   │   │   └── useAuth.js  ← Auth hook
│   │   └── pages/
│   │       ├── Dashboard/
│   │       ├── Patients/
│   │       └── Appointments/
│
├── keycloak/
│   └── themes/
│       └── hospital-theme/
│           └── login/
│               ├── theme.properties
│               ├── resources/css/login.css
│               └── messages/messages_en.properties
│
└── docker-compose.yml      ← Keycloak container
```

---


