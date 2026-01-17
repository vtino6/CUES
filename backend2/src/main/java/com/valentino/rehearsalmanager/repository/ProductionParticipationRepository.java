package com.valentino.rehearsalmanager.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.valentino.rehearsalmanager.model.ProductionParticipation;

public interface ProductionParticipationRepository extends JpaRepository<ProductionParticipation, Long> {
    
    Optional<ProductionParticipation> findByProductionIdAndUserId(Long productionId, Long userId);
    
    boolean existsByProductionIdAndUserId(Long productionId, Long userId);
    
    @EntityGraph(attributePaths = {"production", "production.createdBy", "production.plays", "production.selectedScript", "user"})
    @Query("SELECT pp FROM ProductionParticipation pp WHERE pp.user.id = :userId")
    List<ProductionParticipation> findByUserIdWithProductionAndPlay(@Param("userId") Long userId);
    
    @EntityGraph(attributePaths = {"user", "user.roles", "user.roles.privileges", "production", "production.createdBy"})
    @Query("SELECT pp FROM ProductionParticipation pp WHERE pp.production.id = :productionId")
    List<ProductionParticipation> findByProductionIdWithUserAndRoles(@Param("productionId") Long productionId);
    
    List<ProductionParticipation> findByUserId(Long userId);
    
    List<ProductionParticipation> findByProductionId(Long productionId);
}
