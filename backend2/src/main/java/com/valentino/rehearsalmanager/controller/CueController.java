package com.valentino.rehearsalmanager.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import com.valentino.rehearsalmanager.model.Cue;
import com.valentino.rehearsalmanager.model.CueReadReceipt;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.CueService;
import com.valentino.rehearsalmanager.service.UserService;

@RestController
@RequestMapping("/cues")
public class CueController {

    private final CueService cueService;
    private final UserService userService;

    public CueController(CueService cueService, UserService userService) {
        this.cueService = cueService;
        this.userService = userService;
    }

    /**
     * Get all cues for the current user
     */
    @GetMapping("/my-cues")
    public ResponseEntity<List<Cue>> getMyCues() {
        try {
            User currentUser = getCurrentUser();
            List<Cue> cues = cueService.getCuesForUser(currentUser.getId());
            return ResponseEntity.ok(cues);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .build();
        }
    }

    /**
     * Get cues for a specific production (for current user)
     */
    @GetMapping("/production/{productionId}")
    public ResponseEntity<List<Cue>> getCuesForProduction(@PathVariable Long productionId) {
        try {
            User currentUser = getCurrentUser();
            List<Cue> cues = cueService.getCuesForProductionAndUser(productionId, currentUser.getId());
            return ResponseEntity.ok(cues);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .build();
        }
    }

    /**
     * Get all cues for a production (for director view - shows all actors' cues)
     */
    @GetMapping("/production/{productionId}/all")
    public ResponseEntity<List<Cue>> getAllCuesForProduction(@PathVariable Long productionId) {
        try {
            User currentUser = getCurrentUser();
            // Check if user has permission to view all cues (director)
            if (!currentUser.hasPrivilege("MANAGE_SESSIONS")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .build();
            }
            List<Cue> cues = cueService.getCuesForProduction(productionId);
            return ResponseEntity.ok(cues);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .build();
        }
    }

    /**
     * Get a specific cue by ID
     */
    @GetMapping("/{id}")
    public ResponseEntity<Cue> getCueById(@PathVariable Long id) {
        try {
            return cueService.getCueById(id)
                    .map(ResponseEntity::ok)
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .build();
        }
    }

    /**
     * Create a new cue (message)
     */
    @PostMapping("/create")
    public ResponseEntity<Cue> createCue(@RequestBody Map<String, Object> request) {
        try {
            User currentUser = getCurrentUser();
            // Check if user has permission to create cues (director/admin)
            if (!currentUser.hasPrivilege("MANAGE_SESSIONS")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .build();
            }
            
            Long productionId = Long.valueOf(request.get("productionId").toString());
            String message = request.get("message").toString();
            Long targetUserId = request.get("targetUserId") != null 
                ? Long.valueOf(request.get("targetUserId").toString()) 
                : null;
            
            Cue cue;
            if (targetUserId != null) {
                cue = cueService.createCueForUser(productionId, currentUser.getId(), targetUserId, message);
            } else {
                cue = cueService.createCueForAllActors(productionId, currentUser.getId(), message);
            }
            
            return ResponseEntity.ok(cue);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .build();
        }
    }

    /**
     * Mark a cue as read
     */
    @PostMapping("/{id}/read")
    public ResponseEntity<CueReadReceipt> markCueAsRead(@PathVariable Long id) {
        try {
            User currentUser = getCurrentUser();
            CueReadReceipt receipt = cueService.markCueAsRead(id, currentUser.getId());
            return ResponseEntity.ok(receipt);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .build();
        }
    }

    /**
     * Get count of unread cues for current user (optionally filtered by production)
     */
    @GetMapping("/unread-count")
    public ResponseEntity<Map<String, Long>> getUnreadCount(@RequestParam(required = false) Long productionId) {
        try {
            User currentUser = getCurrentUser();
            long count;
            if (productionId != null) {
                count = cueService.getUnreadCountForUserAndProduction(currentUser.getId(), productionId);
            } else {
                count = cueService.getUnreadCountForUser(currentUser.getId());
            }
            return ResponseEntity.ok(Map.of("count", count));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .build();
        }
    }

    /**
     * Check if user has read a cue
     */
    @GetMapping("/{id}/read-status")
    public ResponseEntity<Map<String, Boolean>> getReadStatus(@PathVariable Long id) {
        try {
            User currentUser = getCurrentUser();
            boolean hasRead = cueService.hasUserReadCue(id, currentUser.getId());
            return ResponseEntity.ok(Map.of("hasRead", hasRead));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .build();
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


