package com.valentino.rehearsalmanager.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import com.valentino.rehearsalmanager.model.Play;

public interface PlayRepository extends JpaRepository<Play, Long> {
    
    // Optimized query that loads production but avoids loading User relationships (which have eager roles)
    // This ensures production.id is available for frontend filtering
    @Query("SELECT DISTINCT p FROM Play p LEFT JOIN FETCH p.production")
    List<Play> findAllOptimized();
}
