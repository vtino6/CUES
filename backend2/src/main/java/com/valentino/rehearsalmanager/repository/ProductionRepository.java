package com.valentino.rehearsalmanager.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.valentino.rehearsalmanager.model.Production;

public interface ProductionRepository extends JpaRepository<Production, Long> {
    
    Optional<Production> findByCodeIgnoreCase(String code);
    
    boolean existsByCodeIgnoreCase(String code);
    
    @EntityGraph(attributePaths = {"createdBy", "plays", "selectedScript"})
    @Query("SELECT p FROM Production p WHERE p.isActive = true")
    List<Production> findAllActiveWithRelations();
    
    @EntityGraph(attributePaths = {"createdBy", "plays", "selectedScript"})
    @Query("SELECT p FROM Production p WHERE p.createdBy.id = :userId")
    List<Production> findByCreatedById(Long userId);
    
    @EntityGraph(attributePaths = {"createdBy", "plays", "selectedScript"})
    Optional<Production> findById(Long id);
    
    @Query("SELECT p FROM Production p WHERE p.selectedScript.id = :scriptId")
    List<Production> findBySelectedScriptId(@Param("scriptId") Long scriptId);
}
