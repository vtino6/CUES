package com.valentino.rehearsalmanager.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.valentino.rehearsalmanager.model.Cue;

public interface CueRepository extends JpaRepository<Cue, Long> {
    
    @EntityGraph(attributePaths = {"production", "createdBy", "targetUser"})
    @Query("SELECT DISTINCT c FROM Cue c LEFT JOIN FETCH c.readReceipts rr LEFT JOIN FETCH rr.user WHERE c.production.id = :productionId ORDER BY c.createdAt DESC")
    List<Cue> findByProductionIdOrderByCreatedAtDesc(@Param("productionId") Long productionId);
    
    @EntityGraph(attributePaths = {"production", "createdBy", "targetUser"})
    @Query("SELECT DISTINCT c FROM Cue c LEFT JOIN FETCH c.readReceipts rr LEFT JOIN FETCH rr.user WHERE c.targetUser.id = :userId OR (c.targetAllActors = true AND (EXISTS (SELECT pp FROM ProductionParticipation pp WHERE pp.production.id = c.production.id AND pp.user.id = :userId) OR c.production.createdBy.id = :userId)) ORDER BY c.createdAt DESC")
    List<Cue> findForUser(@Param("userId") Long userId);
    
    @EntityGraph(attributePaths = {"production", "createdBy", "targetUser"})
    @Query("SELECT DISTINCT c FROM Cue c LEFT JOIN FETCH c.readReceipts rr LEFT JOIN FETCH rr.user WHERE c.production.id = :productionId AND (c.targetUser.id = :userId OR (c.targetAllActors = true AND (EXISTS (SELECT pp FROM ProductionParticipation pp WHERE pp.production.id = c.production.id AND pp.user.id = :userId) OR c.production.createdBy.id = :userId))) ORDER BY c.createdAt DESC")
    List<Cue> findByProductionIdAndUser(@Param("productionId") Long productionId, @Param("userId") Long userId);
    
    @Override
    @EntityGraph(attributePaths = {"production", "createdBy", "targetUser", "readReceipts", "readReceipts.user"})
    Optional<Cue> findById(Long id);
    
    @Query("SELECT COUNT(c) FROM Cue c WHERE c.createdBy.id <> :userId AND (c.targetUser.id = :userId OR (c.targetAllActors = true AND (EXISTS (SELECT pp FROM ProductionParticipation pp WHERE pp.production.id = c.production.id AND pp.user.id = :userId) OR c.production.createdBy.id = :userId))) AND NOT EXISTS (SELECT crr FROM CueReadReceipt crr WHERE crr.cue.id = c.id AND crr.user.id = :userId)")
    long countUnreadForUser(@Param("userId") Long userId);
    
    @Query("SELECT COUNT(c) FROM Cue c WHERE c.production.id = :productionId AND c.createdBy.id <> :userId AND (c.targetUser.id = :userId OR (c.targetAllActors = true AND (EXISTS (SELECT pp FROM ProductionParticipation pp WHERE pp.production.id = c.production.id AND pp.user.id = :userId) OR c.production.createdBy.id = :userId))) AND NOT EXISTS (SELECT crr FROM CueReadReceipt crr WHERE crr.cue.id = c.id AND crr.user.id = :userId)")
    long countUnreadForUserAndProduction(@Param("userId") Long userId, @Param("productionId") Long productionId);
}


