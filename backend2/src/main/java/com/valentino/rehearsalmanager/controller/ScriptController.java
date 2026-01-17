package com.valentino.rehearsalmanager.controller;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.valentino.rehearsalmanager.model.Script;
import com.valentino.rehearsalmanager.model.ScriptLine;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.service.ScriptService;
import com.valentino.rehearsalmanager.service.UserService;

@RestController
@RequestMapping("/scripts")
public class ScriptController {

    private final ScriptService scriptService;
    private final UserService userService;

    public ScriptController(ScriptService scriptService, UserService userService) {
        this.scriptService = scriptService;
        this.userService = userService;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadScript(
            @RequestParam("file") MultipartFile file,
            @RequestParam("playId") Long playId) {
        try {
            // Check if user has MANAGE_SCRIPTS privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("MANAGE_SCRIPTS")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You don't have permission to upload scripts"));
            }

            Script script = scriptService.uploadScript(file, playId, currentUser.getId());
            return ResponseEntity.ok(script);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/parse")
    public ResponseEntity<?> parseScript(@PathVariable Long id) {
        try {
            // Check if user has MANAGE_SCRIPTS privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("MANAGE_SCRIPTS")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You don't have permission to parse scripts"));
            }

            Script script = scriptService.parseScript(id);
            return ResponseEntity.ok(script);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{id}/rematch")
    public ResponseEntity<?> rematchCharacters(@PathVariable Long id) {
        try {
            // Check if user has MANAGE_SCRIPTS privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("MANAGE_SCRIPTS")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You don't have permission to re-match script characters"));
            }

            Script script = scriptService.rematchCharacters(id);
            return ResponseEntity.ok(script);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/play/{playId}")
    public ResponseEntity<?> getScriptsByPlay(@PathVariable Long playId) {
        try {
            List<Script> scripts = scriptService.findByPlayId(playId);
            return ResponseEntity.ok(scripts);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getScript(@PathVariable Long id) {
        try {
            Script script = scriptService.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Script not found"));
            return ResponseEntity.ok(script);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/lines")
    public ResponseEntity<?> getScriptLines(
            @PathVariable Long id,
            @RequestParam(required = false) String scene) {
        try {
            List<ScriptLine> lines;
            if (scene != null && !scene.isEmpty()) {
                lines = scriptService.getScriptLinesByScene(id, scene);
            } else {
                lines = scriptService.getScriptLines(id);
            }
            return ResponseEntity.ok(lines);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/scenes")
    public ResponseEntity<?> getScenes(@PathVariable Long id) {
        try {
            List<Map<String, Object>> scenes = scriptService.getScenes(id);
            return ResponseEntity.ok(scenes);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteScript(@PathVariable Long id) {
        try {
            // Check if user has MANAGE_SCRIPTS privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("MANAGE_SCRIPTS")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You don't have permission to delete scripts"));
            }

            scriptService.deleteScript(id);
            return ResponseEntity.ok(Map.of("message", "Script deleted successfully"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/play/{playId}/sync-character-scenes")
    public ResponseEntity<?> syncCharacterScenesForPlay(@PathVariable Long playId) {
        try {
            // Check if user has MANAGE_SCRIPTS privilege
            User currentUser = getCurrentUser();
            
            if (!currentUser.hasPrivilege("MANAGE_SCRIPTS")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "You don't have permission to sync character-scene assignments"));
            }

            scriptService.syncAllCharacterScenesForPlay(playId);
            return ResponseEntity.ok(Map.of("message", "Character-scene assignments synced successfully"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/{id}/diagnostic")
    public ResponseEntity<?> diagnosticScriptLines(@PathVariable Long id) {
        try {
            List<ScriptLine> lines = scriptService.getScriptLines(id);
            List<Map<String, Object>> diagnostic = new ArrayList<>();
            
            int linesWithCharacter = 0;
            int linesWithScriptCharacterName = 0;
            int linesWithScene = 0;
            
            for (ScriptLine line : lines) {
                Map<String, Object> info = new HashMap<>();
                info.put("id", line.getId());
                info.put("sequenceOrder", line.getSequenceOrder());
                info.put("scene", line.getScene());
                info.put("lineText", line.getLineText() != null ? 
                    (line.getLineText().length() > 100 ? line.getLineText().substring(0, 100) + "..." : line.getLineText()) 
                    : "null");
                info.put("scriptCharacterName", line.getScriptCharacterName());
                info.put("characterId", line.getCharacter() != null ? line.getCharacter().getId() : null);
                info.put("characterName", line.getCharacter() != null ? line.getCharacter().getName() : null);
                
                diagnostic.add(info);
                
                if (line.getCharacter() != null) linesWithCharacter++;
                if (line.getScriptCharacterName() != null && !line.getScriptCharacterName().isEmpty()) linesWithScriptCharacterName++;
                if (line.getScene() != null && !line.getScene().isEmpty()) linesWithScene++;
            }
            
            Map<String, Object> summary = new HashMap<>();
            summary.put("totalLines", lines.size());
            summary.put("linesWithCharacter", linesWithCharacter);
            summary.put("linesWithScriptCharacterName", linesWithScriptCharacterName);
            summary.put("linesWithScene", linesWithScene);
            summary.put("lines", diagnostic);
            
            return ResponseEntity.ok(summary);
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

