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
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.valentino.rehearsalmanager.model.CharacterScene;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.CharacterSceneService;
import com.valentino.rehearsalmanager.service.UserService;

@RestController
@RequestMapping("/character-scenes")
public class CharacterSceneController {

    private final CharacterSceneService characterSceneService;
    private final UserService userService;

    public CharacterSceneController(CharacterSceneService characterSceneService, UserService userService) {
        this.characterSceneService = characterSceneService;
        this.userService = userService;
    }

    @GetMapping("/play/{playId}/scene")
    public ResponseEntity<?> getCharactersForScene(
            @PathVariable Long playId,
            @RequestParam String sceneKey) {
        try {
            List<CharacterScene> characterScenes = characterSceneService.getCharactersForScene(playId, sceneKey);
            return ResponseEntity.ok(characterScenes);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/play/{playId}/all")
    public ResponseEntity<?> getAllCharacterScenesForPlay(@PathVariable Long playId) {
        try {
            List<CharacterScene> allScenes = characterSceneService.getAllCharacterScenesForPlay(playId);
            return ResponseEntity.ok(allScenes);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/assign")
    public ResponseEntity<?> assignCharacterToScene(@RequestBody Map<String, Object> request) {
        try {
            User currentUser = getCurrentUser();
            Long characterId = Long.valueOf(request.get("characterId").toString());
            Long playId = Long.valueOf(request.get("playId").toString());
            String sceneKey = request.get("sceneKey").toString();
            String sceneLabel = request.containsKey("sceneLabel") ? request.get("sceneLabel").toString() : sceneKey;

            CharacterScene characterScene = characterSceneService.assignCharacterToScene(
                    characterId, playId, sceneKey, sceneLabel, currentUser);
            return ResponseEntity.ok(characterScene);
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/remove")
    public ResponseEntity<?> removeCharacterFromScene(
            @RequestParam Long characterId,
            @RequestParam Long playId,
            @RequestParam String sceneKey) {
        try {
            User currentUser = getCurrentUser();
            characterSceneService.removeCharacterFromScene(characterId, playId, sceneKey, currentUser);
            return ResponseEntity.ok(Map.of("message", "Character removed from scene"));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * @deprecated This endpoint is deprecated. Use /play/{playId}/sync instead.
     * Character-scene assignments are now created directly during script parsing.
     */
    @Deprecated
    @PostMapping("/play/{playId}/auto-match")
    public ResponseEntity<?> autoMatchAllCharacters(@PathVariable Long playId) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", "This endpoint is deprecated. Character-scene assignments are now created automatically during script parsing."));
    }

    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        return userService.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }
}

