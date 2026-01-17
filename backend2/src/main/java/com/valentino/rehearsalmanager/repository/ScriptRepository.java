package com.valentino.rehearsalmanager.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.valentino.rehearsalmanager.model.Script;

public interface ScriptRepository extends JpaRepository<Script, Long> {
    
    @EntityGraph(attributePaths = {"play", "uploadedBy", "lines", "lines.character"})
    Optional<Script> findById(Long id);
    
    @EntityGraph(attributePaths = {"play", "uploadedBy"})
    List<Script> findByPlayId(Long playId);
    
    @EntityGraph(attributePaths = {"play", "uploadedBy", "lines", "lines.character"})
    @Query("SELECT s FROM Script s WHERE s.play.id = :playId ORDER BY s.uploadedAt DESC")
    List<Script> findByPlayIdWithLines(@Param("playId") Long playId);
}





