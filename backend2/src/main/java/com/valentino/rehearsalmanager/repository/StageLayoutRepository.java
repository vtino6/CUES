package com.valentino.rehearsalmanager.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.valentino.rehearsalmanager.model.StageLayout;

public interface StageLayoutRepository extends JpaRepository<StageLayout, Long> {

    @EntityGraph(attributePaths = {"positions", "positions.character", "positions.user"})
    List<StageLayout> findByProductionIdOrderBySceneOrderAsc(Long productionId);

    @EntityGraph(attributePaths = {"positions", "positions.character", "positions.user"})
    Optional<StageLayout> findByProductionIdAndSceneKey(Long productionId, String sceneKey);
    
    @Query("SELECT sl FROM StageLayout sl WHERE sl.script.id = :scriptId")
    List<StageLayout> findByScriptId(@Param("scriptId") Long scriptId);
}

