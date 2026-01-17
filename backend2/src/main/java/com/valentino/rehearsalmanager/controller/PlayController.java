package com.valentino.rehearsalmanager.controller;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import com.valentino.rehearsalmanager.model.Play;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.PlayService;
import com.valentino.rehearsalmanager.service.UserService;

@RestController
@RequestMapping("/plays")
public class PlayController {

    private final PlayService playService;
    private final UserService userService;

    public PlayController(PlayService playService, UserService userService) {
        this.playService = playService;
        this.userService = userService;
    }

    @GetMapping("/all")
    public List<Play> getAllPlays() {
        return playService.findAll();
    }

    @GetMapping("/{id}")
    public Optional<Play> getPlayById(@PathVariable Long id) {
        return playService.findById(id);
    }

    @PostMapping("/add")
    public ResponseEntity<?> addPlay(@RequestBody Play play) {
        try {
            // Check if user has CREATE_PLAY privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("CREATE_PLAY")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("error", "You don't have permission to create plays"));
            }
            
            // Set the creator
            play.setCreatedBy(currentUser);
            
            // Production is optional - can be null for library plays
            Play savedPlay = playService.save(play);
            return ResponseEntity.ok(savedPlay);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(java.util.Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<?> updatePlay(@PathVariable Long id, @RequestBody Play playUpdate) {
        try {
            // Check if user has UPDATE_PLAY privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("UPDATE_PLAY")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("error", "You don't have permission to update plays"));
            }
            
            // Fetch existing play to preserve relationships
            Play existingPlay = playService.findById(id)
                .orElseThrow(() -> new RuntimeException("Play not found with id: " + id));
            
            // Update title (required field, always update if provided)
            if (playUpdate.getTitle() != null && !playUpdate.getTitle().trim().isEmpty()) {
                existingPlay.setTitle(playUpdate.getTitle().trim());
            }
            
            // Update author (optional, allow clearing by setting to null if empty string)
            if (playUpdate.getAuthor() != null) {
                String author = playUpdate.getAuthor().trim();
                existingPlay.setAuthor(author.isEmpty() ? null : author);
            }
            
            // Update description (optional, allow clearing by setting to null if empty string)
            if (playUpdate.getDescription() != null) {
                String description = playUpdate.getDescription().trim();
                existingPlay.setDescription(description.isEmpty() ? null : description);
            }
            
            // Update premiere date (optional, can be null)
            existingPlay.setPremiereDate(playUpdate.getPremiereDate());
            
            Play updatedPlay = playService.save(existingPlay);
            return ResponseEntity.ok(updatedPlay);
        } catch (Exception e) {
            e.printStackTrace(); // Log the full stack trace for debugging
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(java.util.Map.of("error", e.getMessage()));
        }
    }

    // Helper method to get current authenticated user
    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userService.findByUsername(username)
            .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }

    @DeleteMapping("/delete/{id}")
    public void deletePlay(@PathVariable Long id) {
        playService.deleteById(id);
    }
}
