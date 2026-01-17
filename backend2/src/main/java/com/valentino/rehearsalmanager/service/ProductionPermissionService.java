package com.valentino.rehearsalmanager.service;

import java.util.Optional;

import org.springframework.stereotype.Service;

import com.valentino.rehearsalmanager.model.Production;
import com.valentino.rehearsalmanager.model.ProductionParticipation;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.repository.ProductionParticipationRepository;
import com.valentino.rehearsalmanager.repository.ProductionRepository;

@Service
public class ProductionPermissionService {

    private final ProductionRepository productionRepository;
    private final ProductionParticipationRepository participationRepository;

    public ProductionPermissionService(
            ProductionRepository productionRepository,
            ProductionParticipationRepository participationRepository) {
        this.productionRepository = productionRepository;
        this.participationRepository = participationRepository;
    }

    /**
     * Check if user created the production (automatic director)
     */
    public boolean isDirectorOfProduction(User user, Long productionId) {
        Optional<Production> productionOpt = productionRepository.findById(productionId);
        if (productionOpt.isEmpty()) return false;
        
        Production production = productionOpt.get();
        return production.getCreatedBy() != null && 
               production.getCreatedBy().getId().equals(user.getId());
    }

    /**
     * Check if user has a specific role in the production
     */
    public boolean hasRoleInProduction(User user, Long productionId, String role) {
        // Check if user is the creator (automatic director)
        if ("DIRECTOR".equals(role) && isDirectorOfProduction(user, productionId)) {
            return true;
        }
        
        // Check participation roles
        Optional<ProductionParticipation> participationOpt = 
            participationRepository.findByProductionIdAndUserId(productionId, user.getId());
        
        if (participationOpt.isEmpty()) return false;
        
        ProductionParticipation participation = participationOpt.get();
        return participation.hasRole(role);
    }

    /**
     * Check if user can manage the production (DIRECTOR or ADMIN role)
     */
    public boolean canManageProduction(User user, Long productionId) {
        // User created the production (automatic director)
        if (isDirectorOfProduction(user, productionId)) {
            return true;
        }
        
        // Check if user has DIRECTOR or ADMIN role in this production
        return hasRoleInProduction(user, productionId, "DIRECTOR") ||
               hasRoleInProduction(user, productionId, "ADMIN");
    }

    /**
     * Check if user can view the production (participant, director, or admin)
     */
    public boolean canViewProduction(User user, Long productionId) {
        // Can manage = can view
        if (canManageProduction(user, productionId)) {
            return true;
        }
        
        // Check if user is a participant (has participation record)
        return participationRepository.existsByProductionIdAndUserId(productionId, user.getId());
    }

    /**
     * Get user's participation in a production (if exists)
     */
    public Optional<ProductionParticipation> getParticipation(User user, Long productionId) {
        return participationRepository.findByProductionIdAndUserId(productionId, user.getId());
    }

    /**
     * Get user's roles in a production
     */
    public java.util.Set<String> getRolesInProduction(User user, Long productionId) {
        // If user is creator, they have DIRECTOR and ADMIN
        if (isDirectorOfProduction(user, productionId)) {
            return java.util.Set.of("DIRECTOR", "ADMIN");
        }
        
        // Get roles from participation
        Optional<ProductionParticipation> participationOpt = 
            participationRepository.findByProductionIdAndUserId(productionId, user.getId());
        
        if (participationOpt.isEmpty()) {
            return java.util.Set.of();
        }
        
        return participationOpt.get().getRoles();
    }
}
