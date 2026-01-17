package com.valentino.rehearsalmanager.controller;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.valentino.rehearsalmanager.model.Production;
import com.valentino.rehearsalmanager.model.ProductionParticipation;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.repository.ProductionParticipationRepository;
import com.valentino.rehearsalmanager.repository.UserRepository;
import com.valentino.rehearsalmanager.service.ProductionPermissionService;
import com.valentino.rehearsalmanager.service.ProductionService;

@RestController
@RequestMapping("/productions")
public class ProductionController {

    private final ProductionService productionService;
    private final UserRepository userRepository;
    private final ProductionPermissionService productionPermissionService;
    private final ProductionParticipationRepository participationRepository;

    public ProductionController(
            ProductionService productionService, 
            UserRepository userRepository,
            ProductionPermissionService productionPermissionService,
            ProductionParticipationRepository participationRepository) {
        this.productionService = productionService;
        this.userRepository = userRepository;
        this.productionPermissionService = productionPermissionService;
        this.participationRepository = participationRepository;
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }

    @PostMapping("/create")
    public ResponseEntity<?> createProduction(@RequestBody CreateProductionRequest request) {
        try {
            User currentUser = getCurrentUser();
            Production production = productionService.createProduction(
                    currentUser.getId(),
                    request.maxParticipants,
                    request.newPlay, // Can be null if existingPlayId is provided
                    request.existingPlayId, // Can be null if newPlay is provided
                    request.name // Optional production name (defaults to play title)
            );
            return ResponseEntity.ok(production);
        } catch (Exception e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/join")
    public ResponseEntity<?> joinProduction(@RequestBody JoinProductionRequest request) {
        try {
            User currentUser = getCurrentUser();
            ProductionParticipation participation = productionService.joinProduction(
                    request.code.toUpperCase().trim(),
                    currentUser.getId()
            );
            return ResponseEntity.ok(participation);
        } catch (Exception e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/all")
    public ResponseEntity<List<Production>> getAllProductions() {
        List<Production> productions = productionService.findAllActive();
        return ResponseEntity.ok(productions);
    }

    @GetMapping("/my-productions")
    public ResponseEntity<List<Production>> getMyProductions() {
        User currentUser = getCurrentUser();
        List<Production> productions = productionService.findByCreator(currentUser.getId());
        return ResponseEntity.ok(productions);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getProductionById(@PathVariable Long id) {
        try {
            Production production = productionService.findById(id)
                    .orElseThrow(() -> new RuntimeException("Production not found"));
            // Only return if production is active
            if (!production.isActive()) {
                return ResponseEntity.status(404).body(Map.of("error", "Production not found"));
            }
            return ResponseEntity.ok(production);
        } catch (Exception e) {
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/participants")
    public ResponseEntity<List<ProductionParticipation>> getProductionParticipants(@PathVariable Long id) {
        List<ProductionParticipation> participations = productionService.getProductionParticipations(id);
        return ResponseEntity.ok(participations);
    }

    @GetMapping("/my-participations")
    public ResponseEntity<List<ProductionParticipation>> getMyParticipations() {
        User currentUser = getCurrentUser();
        List<ProductionParticipation> participations = productionService.getUserParticipations(currentUser.getId());
        return ResponseEntity.ok(participations);
    }

    @PutMapping("/{productionId}/select-script/{scriptId}")
    public ResponseEntity<?> selectScriptForProduction(
            @PathVariable Long productionId,
            @PathVariable Long scriptId) {
        try {
            User currentUser = getCurrentUser();
            
            // Check if user can manage this production
            if (!productionPermissionService.canManageProduction(currentUser, productionId)) {
                return ResponseEntity.status(403)
                    .body(Map.of("error", "Not authorized to select script for this production"));
            }

            productionService.selectScriptForProduction(productionId, scriptId);
            return ResponseEntity.ok(Map.of("message", "Script selected for production"));
        } catch (Exception e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/{productionId}/participants/{userId}/roles")
    public ResponseEntity<?> assignRoles(
            @PathVariable Long productionId,
            @PathVariable Long userId,
            @RequestBody Set<String> roles) {
        try {
            User currentUser = getCurrentUser();
            
            // Check if current user can manage this production
            if (!productionPermissionService.canManageProduction(currentUser, productionId)) {
                return ResponseEntity.status(403)
                    .body(Map.of("error", "Not authorized to assign roles in this production"));
            }
            
            // Validate roles (only allow DIRECTOR, ADMIN, ACTOR)
            Set<String> validRoles = Set.of("DIRECTOR", "ADMIN", "ACTOR");
            Set<String> filteredRoles = new HashSet<>();
            for (String role : roles) {
                if (validRoles.contains(role)) {
                    filteredRoles.add(role);
                }
            }
            
            // Find or create participation
            Optional<ProductionParticipation> participationOpt = 
                participationRepository.findByProductionIdAndUserId(productionId, userId);
            
            ProductionParticipation participation;
            if (participationOpt.isPresent()) {
                participation = participationOpt.get();
            } else {
                // Create new participation if it doesn't exist
                Production production = productionService.findById(productionId)
                    .orElseThrow(() -> new RuntimeException("Production not found"));
                User targetUser = userRepository.findById(userId)
                    .orElseThrow(() -> new RuntimeException("User not found"));
                
                participation = new ProductionParticipation(production, targetUser);
                participation.setStatus(com.valentino.rehearsalmanager.model.ParticipationStatus.ACCEPTED);
            }
            
            // Update roles
            participation.setRoles(filteredRoles);
            participationRepository.save(participation);
            
            return ResponseEntity.ok(participation);
        } catch (Exception e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/deactivate")
    public ResponseEntity<?> deactivateProduction(@PathVariable Long id) {
        try {
            User currentUser = getCurrentUser();
            
            // Verify production exists
            if (productionService.findById(id).isEmpty()) {
                return ResponseEntity.status(404).body(Map.of("error", "Production not found"));
            }

            // Check if user can manage this production
            if (!productionPermissionService.canManageProduction(currentUser, id)) {
                return ResponseEntity.status(403).body(Map.of("error", "Not authorized"));
            }

            productionService.deactivateProduction(id);
            return ResponseEntity.ok(Map.of("message", "Production deactivated"));
        } catch (Exception e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteProduction(@PathVariable Long id) {
        try {
            User currentUser = getCurrentUser();
            
            // Verify production exists
            if (productionService.findById(id).isEmpty()) {
                return ResponseEntity.status(404).body(Map.of("error", "Production not found"));
            }

            // Check if user can manage this production
            if (!productionPermissionService.canManageProduction(currentUser, id)) {
                return ResponseEntity.status(403).body(Map.of("error", "Not authorized"));
            }

            productionService.deleteProduction(id);
            return ResponseEntity.ok(Map.of("message", "Production deleted"));
        } catch (Exception e) {
            return ResponseEntity.status(400).body(Map.of("error", e.getMessage()));
        }
    }

    // DTOs
    public static class CreateProductionRequest {
        public com.valentino.rehearsalmanager.model.Play newPlay; // Create new play (if existingPlayId is null)
        public Long existingPlayId; // Use existing play (if newPlay is null)
        public String name; // Optional production name (defaults to play title)
        public Integer maxParticipants;
    }

    public static class JoinProductionRequest {
        public String code;
    }
}
