package com.valentino.rehearsalmanager.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.valentino.rehearsalmanager.dto.StageLayoutResponse;
import com.valentino.rehearsalmanager.dto.StageMappingResponse;
import com.valentino.rehearsalmanager.dto.StageMappingUpdateRequest;
import com.valentino.rehearsalmanager.dto.StageLayoutUpdateRequest;
import com.valentino.rehearsalmanager.dto.StagePositionRequest;
import com.valentino.rehearsalmanager.dto.StagePositionResponse;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.StageLayoutService;
import com.valentino.rehearsalmanager.service.StageMappingService;
import com.valentino.rehearsalmanager.service.UserService;

@RestController
@RequestMapping("/stage")
public class StageController {

    private final StageLayoutService stageLayoutService;
    private final StageMappingService stageMappingService;
    private final UserService userService;

    public StageController(StageLayoutService stageLayoutService,
            StageMappingService stageMappingService,
            UserService userService) {
        this.stageLayoutService = stageLayoutService;
        this.stageMappingService = stageMappingService;
        this.userService = userService;
    }

    @GetMapping("/production/{productionId}")
    public ResponseEntity<?> getLayouts(@PathVariable Long productionId,
            @RequestParam(required = false) String sceneKey) {
        try {
            if (sceneKey != null) {
                StageLayoutResponse layout = stageLayoutService.getLayoutForScene(productionId, sceneKey);
                return ResponseEntity.ok(layout);
            }
            List<StageLayoutResponse> layouts = stageLayoutService.getLayoutsForProduction(productionId);
            return ResponseEntity.ok(layouts);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/mappings/production/{productionId}")
    public ResponseEntity<?> getMapping(@PathVariable Long productionId,
            @RequestParam String sceneKey) {
        try {
            User currentUser = getCurrentUser();
            StageMappingResponse response = stageMappingService.getMapping(productionId, sceneKey, currentUser);
            return ResponseEntity.ok(response);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/mappings/production/{productionId}")
    public ResponseEntity<?> updateMapping(@PathVariable Long productionId,
            @RequestParam String sceneKey,
            @RequestBody StageMappingUpdateRequest request) {
        try {
            User currentUser = getCurrentUser();
            StageMappingResponse response = stageMappingService.updateMapping(productionId, sceneKey, request, currentUser);
            return ResponseEntity.ok(response);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/layouts/{layoutId}")
    public ResponseEntity<?> updateLayout(@PathVariable Long layoutId,
            @RequestBody StageLayoutUpdateRequest request) {
        try {
            User currentUser = getCurrentUser();
            StageLayoutResponse response = stageLayoutService.updateLayout(layoutId, request, currentUser);
            return ResponseEntity.ok(response);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/layouts/{layoutId}/positions")
    public ResponseEntity<?> createPosition(@PathVariable Long layoutId,
            @RequestBody StagePositionRequest request) {
        try {
            User currentUser = getCurrentUser();
            StagePositionResponse response = stageLayoutService.createPosition(layoutId, request, currentUser);
            return ResponseEntity.ok(response);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PutMapping("/positions/{positionId}")
    public ResponseEntity<?> updatePosition(@PathVariable Long positionId,
            @RequestBody StagePositionRequest request) {
        try {
            User currentUser = getCurrentUser();
            StagePositionResponse response = stageLayoutService.updatePosition(positionId, request, currentUser);
            return ResponseEntity.ok(response);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/positions/{positionId}")
    public ResponseEntity<?> deletePosition(@PathVariable Long positionId) {
        try {
            User currentUser = getCurrentUser();
            stageLayoutService.deletePosition(positionId, currentUser);
            return ResponseEntity.ok(Map.of("message", "Position deleted"));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userService.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }
}

