package com.valentino.rehearsalmanager.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.valentino.rehearsalmanager.model.CueReadReceipt;

public interface CueReadReceiptRepository extends JpaRepository<CueReadReceipt, Long> {
    
    @Query("SELECT crr FROM CueReadReceipt crr WHERE crr.cue.id = :cueId AND crr.user.id = :userId")
    Optional<CueReadReceipt> findByCueIdAndUserId(@Param("cueId") Long cueId, @Param("userId") Long userId);
    
    boolean existsByCueIdAndUserId(Long cueId, Long userId);
}


