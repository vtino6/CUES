import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import { getProductionParticipants, getMyParticipations } from "../API/api";

/**
 * Hook to manage production-scoped permissions
 * @param {number|null} productionId - The production ID to check permissions for
 * @returns {object} Permission checks and user's roles in the production
 */
export const useProductionPermissions = (productionId) => {
  const { user } = useAuth();
  const [participations, setParticipations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load user's participations on mount
  useEffect(() => {
    const loadParticipations = async () => {
      if (!user) {
        setLoading(false);
        return;
      }
      try {
        const response = await getMyParticipations();
        setParticipations(response.data || []);
      } catch (error) {
        console.error("Error loading participations:", error);
        setParticipations([]);
      } finally {
        setLoading(false);
      }
    };
    loadParticipations();
  }, [user]);

  // Get current production participation
  const currentParticipation = useMemo(() => {
    if (!productionId || !user) return null;
    return participations.find((p) => p.production?.id === productionId);
  }, [participations, productionId, user]);

  // Get user's roles in the current production
  const rolesInProduction = useMemo(() => {
    if (!currentParticipation) {
      // Check if user is the creator (automatic director)
      const production = participations.find((p) => p.production?.id === productionId)?.production;
      if (production?.createdBy?.id === user?.id) {
        return ["DIRECTOR", "ADMIN"];
      }
      return [];
    }
    return currentParticipation.roles || [];
  }, [currentParticipation, participations, productionId, user]);

  // Permission checks
  const canManageProduction = useMemo(() => {
    if (!productionId || !user) return false;
    
    // Check if user is creator (automatic director) - check in participations first
    const participation = participations.find((p) => p.production?.id === productionId);
    if (participation?.production?.createdBy?.id === user.id) {
      return true;
    }
    
    // Check if user has DIRECTOR or ADMIN role in their participation
    const participationRoles = participation?.roles || [];
    if (participationRoles.includes("DIRECTOR") || participationRoles.includes("ADMIN")) {
      return true;
    }
    
    return false;
  }, [productionId, user, participations]);

  const canViewProduction = useMemo(() => {
    if (!productionId || !user) return false;
    
    // Can manage = can view
    if (canManageProduction) return true;
    
    // Check if user is a participant
    return !!currentParticipation;
  }, [productionId, user, canManageProduction, currentParticipation]);

  const hasRole = (roleName) => {
    return rolesInProduction.includes(roleName);
  };

  const isDirector = useMemo(() => {
    if (!productionId || !user) return false;
    const production = participations.find((p) => p.production?.id === productionId)?.production;
    return production?.createdBy?.id === user.id || rolesInProduction.includes("DIRECTOR");
  }, [productionId, user, participations, rolesInProduction]);

  const isAdmin = useMemo(() => {
    return rolesInProduction.includes("ADMIN");
  }, [rolesInProduction]);

  const isActor = useMemo(() => {
    return rolesInProduction.includes("ACTOR");
  }, [rolesInProduction]);

  return {
    loading,
    rolesInProduction,
    canManageProduction,
    canViewProduction,
    hasRole,
    isDirector,
    isAdmin,
    isActor,
    participation: currentParticipation,
  };
};
