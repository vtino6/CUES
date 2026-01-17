package com.valentino.rehearsalmanager.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.valentino.rehearsalmanager.model.CharacterScene;

public interface CharacterSceneRepository extends JpaRepository<CharacterScene, Long> {
    List<CharacterScene> findByPlayIdAndSceneKey(Long playId, String sceneKey);
    List<CharacterScene> findByPlayId(Long playId);
    List<CharacterScene> findByCharacterIdAndPlayId(Long characterId, Long playId);
    Optional<CharacterScene> findByCharacterIdAndPlayIdAndSceneKey(Long characterId, Long playId, String sceneKey);
    void deleteByCharacterIdAndPlayIdAndSceneKey(Long characterId, Long playId, String sceneKey);
}

