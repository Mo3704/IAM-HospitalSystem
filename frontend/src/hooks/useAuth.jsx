import { createContext, useContext, useState, useEffect } from 'react';
import {
    initKeycloak,
    login,
    logout,
    isAuthenticated,
    getUserInfo,
    hasRole,
    isAdmin,
    isDoctor,
    isNurse
} from '../services/keycloak';

// Create Auth Context
const AuthContext = createContext(null);

// Auth Provider Component
export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        const init = async () => {
            try {
                const auth = await initKeycloak();
                setAuthenticated(auth);

                if (auth) {
                    setUser(getUserInfo());
                }
                // Clear any previous error on successful init
                setError(null);
            } catch (err) {
                console.error('Keycloak initialization error:', err);
                // Don't set error - just allow user to try login
                setAuthenticated(false);
            } finally {
                setLoading(false);
            }
        };

        init();
    }, []);

    const handleLogin = async () => {
        try {
            await login();
        } catch (err) {
            setError('Login failed');
            console.error(err);
        }
    };

    const handleLogout = async () => {
        try {
            await logout();
            setUser(null);
            setAuthenticated(false);
        } catch (err) {
            setError('Logout failed');
            console.error(err);
        }
    };

    const value = {
        user,
        loading,
        authenticated,
        error,
        login: handleLogin,
        logout: handleLogout,
        hasRole,
        isAdmin: () => isAdmin(),
        isDoctor: () => isDoctor(),
        isNurse: () => isNurse()
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook to use auth context
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default useAuth;
