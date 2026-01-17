package com.valentino.rehearsalmanager.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.valentino.rehearsalmanager.model.StagePosition;

public interface StagePositionRepository extends JpaRepository<StagePosition, Long> {
    List<StagePosition> findByLayoutIdOrderByDisplayOrderAsc(Long layoutId);
}





