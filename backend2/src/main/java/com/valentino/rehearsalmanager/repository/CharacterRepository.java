package com.valentino.rehearsalmanager.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import com.valentino.rehearsalmanager.model.Character;

public interface CharacterRepository extends JpaRepository<Character, Long> {

    Optional<Character> findByName(String name);

    @EntityGraph(attributePaths = {"assignments", "assignments.user", "play"})
    @Query("SELECT c FROM Character c")
    List<Character> findAllWithRelations();
    
    List<Character> findByPlayId(Long playId);
}
