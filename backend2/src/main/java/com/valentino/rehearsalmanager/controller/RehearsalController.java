package com.valentino.rehearsalmanager.controller;

import java.util.List;
import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import com.valentino.rehearsalmanager.model.Rehearsal;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.RehearsalService;
import com.valentino.rehearsalmanager.service.UserService;

@RestController
@RequestMapping("/rehearsals")
public class RehearsalController {

    private final RehearsalService rehearsalService;
    private final UserService userService;

    public RehearsalController(RehearsalService rehearsalService, UserService userService) {
        this.rehearsalService = rehearsalService;
        this.userService = userService;
    }

    @GetMapping("/all")
    public List<Rehearsal> getAllRehearsals() {
        return rehearsalService.findAll();
    }

    @GetMapping("/{id}")
    public Optional<Rehearsal> getRehearsalById(@PathVariable Long id) {
        return rehearsalService.findById(id);
    }

    @PostMapping("/add")
    public Rehearsal addRehearsal(@RequestBody Rehearsal rehearsal) {
        return rehearsalService.save(rehearsal);
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<?> updateRehearsal(@PathVariable Long id, @RequestBody Rehearsal rehearsalUpdate) {
        try {
            // Check if user has UPDATE_REHEARSAL privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("UPDATE_REHEARSAL")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("error", "You don't have permission to update rehearsals"));
            }
            
            // Fetch existing rehearsal to preserve relationships
            Rehearsal existingRehearsal = rehearsalService.findById(id)
                .orElseThrow(() -> new RuntimeException("Rehearsal not found with id: " + id));
            
            // Update only the fields that are provided
            if (rehearsalUpdate.getDate() != null) {
                existingRehearsal.setDate(rehearsalUpdate.getDate());
            }
            if (rehearsalUpdate.getStartTime() != null) {
                existingRehearsal.setStartTime(rehearsalUpdate.getStartTime());
            }
            if (rehearsalUpdate.getEndTime() != null) {
                existingRehearsal.setEndTime(rehearsalUpdate.getEndTime());
            }
            
            // Handle optional string fields (allow clearing by setting to null if empty)
            if (rehearsalUpdate.getLocation() != null) {
                String location = rehearsalUpdate.getLocation().trim();
                existingRehearsal.setLocation(location.isEmpty() ? null : location);
            }
            if (rehearsalUpdate.getNotes() != null) {
                String notes = rehearsalUpdate.getNotes().trim();
                existingRehearsal.setNotes(notes.isEmpty() ? null : notes);
            }
            
            Rehearsal updatedRehearsal = rehearsalService.save(existingRehearsal);
            return ResponseEntity.ok(updatedRehearsal);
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
    public ResponseEntity<?> deleteRehearsal(@PathVariable Long id) {
        try {
            // Check if user has DELETE_REHEARSAL privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("DELETE_REHEARSAL")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(java.util.Map.of("error", "You don't have permission to delete rehearsals"));
            }
            
            // Check if rehearsal exists
            if (!rehearsalService.findById(id).isPresent()) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(java.util.Map.of("error", "Rehearsal not found with id: " + id));
            }
            
            rehearsalService.deleteById(id);
            return ResponseEntity.ok(java.util.Map.of("message", "Rehearsal deleted successfully"));
        } catch (Exception e) {
            e.printStackTrace(); // Log the full stack trace for debugging
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(java.util.Map.of("error", e.getMessage()));
        }
    }
}
