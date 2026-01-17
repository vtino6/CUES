package com.valentino.rehearsalmanager.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.valentino.rehearsalmanager.model.StageMapping;

public interface StageMappingRepository extends JpaRepository<StageMapping, Long> {
    Optional<StageMapping> findByProductionIdAndSceneKey(Long productionId, String sceneKey);
    Optional<StageMapping> findByLayoutId(Long layoutId);
}

