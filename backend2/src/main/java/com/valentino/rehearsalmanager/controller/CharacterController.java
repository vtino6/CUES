package com.valentino.rehearsalmanager.controller;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import com.valentino.rehearsalmanager.model.Character;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.CharacterService;
import com.valentino.rehearsalmanager.service.UserService;

@RestController
@RequestMapping("/characters")
public class CharacterController {

    private final CharacterService characterService;
    private final UserService userService;

    public CharacterController(CharacterService characterService, UserService userService) {
        this.characterService = characterService;
        this.userService = userService;
    }

    @GetMapping("/all")
    public List<Character> getAllCharacters() {
        return characterService.findAll();
    }

    @GetMapping("/{id}")
    public Optional<Character> getCharacterById(@PathVariable Long id) {
        return characterService.findById(id);
    }

    @PostMapping("/add")
    public ResponseEntity<?> addCharacter(@RequestBody Character character) {
        try {
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("CREATE_CHARACTER")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You don't have permission to create characters"));
            }
            
            Character savedCharacter = characterService.save(character);
            return ResponseEntity.ok(savedCharacter);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<?> updateCharacter(@PathVariable Long id, @RequestBody Character characterUpdate) {
        try {
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("UPDATE_CHARACTER")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You don't have permission to update characters"));
            }
            
            Character existingCharacter = characterService.findById(id)
                .orElseThrow(() -> new RuntimeException("Character not found with id: " + id));
            
            if (characterUpdate.getName() != null) {
                existingCharacter.setName(characterUpdate.getName().trim());
            }
            if (characterUpdate.getDescription() != null) {
                String description = characterUpdate.getDescription().trim();
                existingCharacter.setDescription(description.isEmpty() ? null : description);
            }
            // Play relationship should not be changed via update
            
            Character updatedCharacter = characterService.save(existingCharacter);
            return ResponseEntity.ok(updatedCharacter);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<?> deleteCharacter(@PathVariable Long id) {
        try {
            // Check if user has DELETE_CHARACTER privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("DELETE_CHARACTER")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You don't have permission to delete characters"));
            }
            
            // Check if character exists
            if (!characterService.findById(id).isPresent()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Character not found with id: " + id));
            }
            
            characterService.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Character deleted successfully"));
        } catch (Exception e) {
            e.printStackTrace(); // Log the full stack trace for debugging
            String errorMessage = e.getMessage();
            if (errorMessage == null || errorMessage.isEmpty()) {
                errorMessage = "Failed to delete character. It may be referenced by other entities.";
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", errorMessage));
        }
    }

    // Helper method to get current authenticated user
    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userService.findByUsername(username)
            .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }
}
