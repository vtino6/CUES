import { useAuth } from "../context/AuthContext";

const PermissionGate = ({ privilege, role, children, fallback = null }) => {
  const { hasPrivilege, hasRole } = useAuth();

  // Check privilege first, then role
  if (privilege && !hasPrivilege(privilege)) {
    return fallback;
  }

  if (role && !hasRole(role)) {
    return fallback;
  }

  // If no privilege or role specified, show children (for authenticated users)
  if (!privilege && !role) {
    return children;
  }

  return children;
};

export default PermissionGate;




