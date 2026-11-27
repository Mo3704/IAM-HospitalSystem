import Keycloak from 'keycloak-js';

// Keycloak configuration
const keycloakConfig = {
  url: 'http://localhost:8080',
  realm: 'hospital-realm',
  clientId: 'hospital-frontend'
};

// Create Keycloak instance
const keycloak = new Keycloak(keycloakConfig);

// Initialize Keycloak
export const initKeycloak = async () => {
  try {
    const authenticated = await keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false,
      enableLogging: true
    });

    if (authenticated) {
      console.log('User is authenticated');
      // Set up token refresh
      setInterval(() => {
        keycloak.updateToken(70).catch(() => {
          console.warn('Failed to refresh token, logging out...');
          keycloak.logout();
        });
      }, 60000);
    } else {
      console.log('User is not authenticated');
    }

    return authenticated;
  } catch (error) {
    console.error('Failed to initialize Keycloak:', error);
    // Don't throw - allow app to show login button
    return false;
  }
};

// Login function
export const login = () => {
  return keycloak.login();
};

// Logout function
export const logout = () => {
  return keycloak.logout({ redirectUri: window.location.origin });
};

// Get access token
export const getToken = () => {
  return keycloak.token;
};

// Check if authenticated
export const isAuthenticated = () => {
  return !!keycloak.token;
};

// Get user info
export const getUserInfo = () => {
  if (!keycloak.tokenParsed) return null;

  return {
    username: keycloak.tokenParsed.preferred_username,
    email: keycloak.tokenParsed.email,
    name: keycloak.tokenParsed.name || keycloak.tokenParsed.preferred_username,
    firstName: keycloak.tokenParsed.given_name,
    lastName: keycloak.tokenParsed.family_name,
    roles: getRoles()
  };
};

// Get user roles
export const getRoles = () => {
  const roles = new Set();

  // Realm roles
  if (keycloak.tokenParsed?.realm_access?.roles) {
    keycloak.tokenParsed.realm_access.roles.forEach(role => roles.add(role));
  }

  // Client roles
  if (keycloak.tokenParsed?.resource_access) {
    Object.values(keycloak.tokenParsed.resource_access).forEach(access => {
      if (access.roles) {
        access.roles.forEach(role => roles.add(role));
      }
    });
  }

  return Array.from(roles);
};

// Check if user has a specific role
export const hasRole = (role) => {
  const roles = getRoles();
  if (Array.isArray(role)) {
    return role.some(r => roles.includes(r));
  }
  return roles.includes(role);
};

// Check if user is admin
export const isAdmin = () => hasRole('admin');

// Check if user is doctor
export const isDoctor = () => hasRole('doctor');

// Check if user is nurse
export const isNurse = () => hasRole('nurse');

// Update token
export const updateToken = async (minValidity = 30) => {
  try {
    const refreshed = await keycloak.updateToken(minValidity);
    if (refreshed) {
      console.log('Token was refreshed');
    }
    return keycloak.token;
  } catch (error) {
    console.error('Failed to refresh token:', error);
    throw error;
  }
};

export default keycloak;
