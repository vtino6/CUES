package com.valentino.rehearsalmanager.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import com.valentino.rehearsalmanager.model.Rehearsal;

public interface RehearsalRepository extends JpaRepository<Rehearsal, Long> {
    
    // Optimized query that loads play but not User relationships
    @Query("SELECT DISTINCT r FROM Rehearsal r LEFT JOIN FETCH r.play")
    List<Rehearsal> findAllOptimized();
}
