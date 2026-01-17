package com.valentino.rehearsalmanager.repository;

import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import com.valentino.rehearsalmanager.model.Assignment;

public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
	
	boolean existsByUser_IdAndCharacter_Id(Long userId, Long characterId);
	
	boolean existsByUser_Id(Long userId);

	// Fetch assignments with user, character, and play relationships eagerly
	@EntityGraph(attributePaths = {"user", "character", "character.play"})
	@Query("SELECT a FROM Assignment a")
	List<Assignment> findAllWithRelations();
}
