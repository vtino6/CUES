package com.valentino.rehearsalmanager.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.valentino.rehearsalmanager.dto.AssignmentRequest;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.model.Assignment;
import com.valentino.rehearsalmanager.model.Character;
import com.valentino.rehearsalmanager.repository.UserRepository;
import com.valentino.rehearsalmanager.repository.AssignmentRepository;
import com.valentino.rehearsalmanager.repository.CharacterRepository;

@Service
public class AssignmentService {

    private final AssignmentRepository assignmentRepository;
    private final UserRepository userRepository;
    private final CharacterRepository characterRepository;

    public AssignmentService(
        AssignmentRepository assignmentRepository,
        UserRepository userRepository,
        CharacterRepository characterRepository
    ) {
        this.assignmentRepository = assignmentRepository;
        this.userRepository = userRepository;
        this.characterRepository = characterRepository;
    }

    public List<Assignment> findAll() {
        return assignmentRepository.findAllWithRelations();
    }

    public Optional<Assignment> findById(Long id) {
        return assignmentRepository.findById(id);
    }

    // ⚠️ Existing save() stays unchanged for backwards compatibility
    public Assignment save(Assignment assignment) {
        boolean exists = assignmentRepository
            .existsByUser_IdAndCharacter_Id(
                assignment.getUser().getId(),
                assignment.getCharacter().getId()
            );

        if (exists) {
            throw new IllegalStateException("This user is already assigned to this character.");
        }

        return assignmentRepository.save(assignment);
    }

    // ⭐ Creates an assignment from userId + characterId
    public Assignment createFromNames(AssignmentRequest req) {
        if (req.userId == null || req.characterId == null) {
            throw new IllegalArgumentException("userId and characterId must be provided");
        }

        User user = userRepository.findById(req.userId)
            .orElseThrow(() -> new RuntimeException("User not found with id: " + req.userId));
        
        // Check if user has ACTOR role
        if (!user.hasRole("ACTOR")) {
            throw new IllegalArgumentException("User does not have ACTOR role");
        }
        
        Character character = characterRepository.findById(req.characterId)
            .orElseThrow(() -> new RuntimeException("Character not found with id: " + req.characterId));

        boolean exists = assignmentRepository
            .existsByUser_IdAndCharacter_Id(user.getId(), character.getId());

        if (exists) {
            throw new IllegalStateException("This user is already assigned to this character.");
        }

        Assignment assignment = new Assignment();
        assignment.setAssignedDate(LocalDate.parse(req.assignedDate));
        assignment.setUser(user);
        assignment.setCharacter(character);

        return assignmentRepository.save(assignment);
    }

    public void deleteById(Long id) {
        assignmentRepository.deleteById(id);
    }
}
