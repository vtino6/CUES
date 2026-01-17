import { createContext, useContext, useState, useEffect } from "react";
import {
  login as loginAPI,
  register as registerAPI,
  getCurrentUser,
} from "../API/api";

const AuthContext = createContext(null);

// Component export for Fast Refresh compatibility
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [privileges, setPrivileges] = useState([]);
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [loading, setLoading] = useState(true);

  // Load user data on mount if token exists
  useEffect(() => {
    const loadUser = async () => {
      const storedToken = localStorage.getItem("token");
      if (storedToken) {
        try {
          const response = await getCurrentUser();
          setUser(response.data.user);
          setRoles(response.data.roles || []);
          setPrivileges(response.data.privileges || []);
          setToken(storedToken);
        } catch (error) {
          // Token invalid, clear it
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setToken(null);
        }
      }
      setLoading(false);
    };

    loadUser();
  }, []);

  const login = async (username, password) => {
    try {
      const response = await loginAPI({ username, password });
      const { 
        token: newToken, 
        user: userData, 
        roles: userRoles, 
        privileges: userPrivileges 
      } = response.data;

      localStorage.setItem("token", newToken);
      localStorage.setItem("user", JSON.stringify(userData));

      setToken(newToken);
      setUser(userData);
      setRoles(userRoles || []);
      setPrivileges(userPrivileges || []);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || "Login failed",
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await registerAPI(userData);
      const {
        token: newToken,
        user: registeredUser,
        roles: userRoles,
        privileges: userPrivileges,
      } = response.data;

      localStorage.setItem("token", newToken);
      localStorage.setItem("user", JSON.stringify(registeredUser));

      setToken(newToken);
      setUser(registeredUser);
      setRoles(userRoles || []);
      setPrivileges(userPrivileges || []);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || "Registration failed",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken(null);
    setUser(null);
    setRoles([]);
    setPrivileges([]);
  };

  const hasRole = (roleName) => {
    return roles.some(
      (role) =>
        role === roleName || role.toLowerCase() === roleName.toLowerCase()
    );
  };

  const hasPrivilege = (privilege) => {
    return privileges.some(
      (priv) =>
        priv === privilege || priv.toLowerCase() === privilege.toLowerCase()
    );
  };

  const isAuthenticated = () => {
    return !!token && !!user;
  };

  const value = {
    user,
    roles,
    privileges,
    token,
    loading,
    login,
    register,
    logout,
    hasRole,
    hasPrivilege,
    isAuthenticated,
  };

  // Always provide a value, even during initialization
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook export for Fast Refresh compatibility
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === null || context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
