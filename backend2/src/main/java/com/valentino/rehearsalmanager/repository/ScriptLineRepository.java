package com.valentino.rehearsalmanager.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.valentino.rehearsalmanager.model.ScriptLine;

public interface ScriptLineRepository extends JpaRepository<ScriptLine, Long> {
    
    @EntityGraph(attributePaths = {"character"})
    @Query("SELECT sl FROM ScriptLine sl WHERE sl.script.id = :scriptId ORDER BY sl.sequenceOrder ASC")
    List<ScriptLine> findByScriptIdOrderBySequenceOrderAsc(@Param("scriptId") Long scriptId);
    
    @Query("SELECT sl FROM ScriptLine sl WHERE sl.script.id = :scriptId AND sl.character.id = :characterId ORDER BY sl.sequenceOrder ASC")
    List<ScriptLine> findByScriptIdAndCharacterId(@Param("scriptId") Long scriptId, @Param("characterId") Long characterId);
    
    @Query("SELECT sl FROM ScriptLine sl WHERE sl.character.id = :characterId")
    List<ScriptLine> findByCharacterId(@Param("characterId") Long characterId);
}

