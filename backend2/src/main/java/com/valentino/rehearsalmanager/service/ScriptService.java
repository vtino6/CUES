package com.valentino.rehearsalmanager.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.valentino.rehearsalmanager.model.Character;
import com.valentino.rehearsalmanager.model.CharacterScene;
import com.valentino.rehearsalmanager.model.Play;
import com.valentino.rehearsalmanager.model.Script;
import com.valentino.rehearsalmanager.model.ScriptLine;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.repository.CharacterRepository;
import com.valentino.rehearsalmanager.repository.CharacterSceneRepository;
import com.valentino.rehearsalmanager.repository.PlayRepository;
import com.valentino.rehearsalmanager.repository.ScriptLineRepository;
import com.valentino.rehearsalmanager.repository.ScriptRepository;
import com.valentino.rehearsalmanager.repository.UserRepository;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@Service
public class ScriptService {

    private final ScriptRepository scriptRepository;
    private final ScriptLineRepository scriptLineRepository;
    private final PlayRepository playRepository;
    private final UserRepository userRepository;
    private final CharacterRepository characterRepository;
    private final CharacterSceneRepository characterSceneRepository;
    private final ScriptParserService parserService;
    private final CharacterSceneService characterSceneService;
    private final com.valentino.rehearsalmanager.repository.StageLayoutRepository stageLayoutRepository;
    private final com.valentino.rehearsalmanager.repository.ProductionRepository productionRepository;

    @PersistenceContext
    private EntityManager entityManager;

    // Directory to store uploaded scripts
    private static final String UPLOAD_DIR = "uploads/scripts/";

    public ScriptService(
            ScriptRepository scriptRepository,
            ScriptLineRepository scriptLineRepository,
            PlayRepository playRepository,
            UserRepository userRepository,
            CharacterRepository characterRepository,
            CharacterSceneRepository characterSceneRepository,
            ScriptParserService parserService,
            CharacterSceneService characterSceneService,
            com.valentino.rehearsalmanager.repository.StageLayoutRepository stageLayoutRepository,
            com.valentino.rehearsalmanager.repository.ProductionRepository productionRepository) {
        this.scriptRepository = scriptRepository;
        this.scriptLineRepository = scriptLineRepository;
        this.playRepository = playRepository;
        this.userRepository = userRepository;
        this.characterRepository = characterRepository;
        this.characterSceneRepository = characterSceneRepository;
        this.parserService = parserService;
        this.characterSceneService = characterSceneService;
        this.stageLayoutRepository = stageLayoutRepository;
        this.productionRepository = productionRepository;
    }

    /**
     * Upload and save a script file
     * Deletes any existing scripts for the play before uploading the new one
     */
    @Transactional
    public Script uploadScript(MultipartFile file, Long playId, Long userId) throws IOException {
        // Validate file
        if (file.isEmpty()) {
            throw new IllegalArgumentException("File is empty");
        }

        String fileName = file.getOriginalFilename();
        if (fileName == null || fileName.isEmpty()) {
            throw new IllegalArgumentException("File name is empty");
        }

        // Validate file extension
        String extension = getFileExtension(fileName).toLowerCase();
        if (!isValidFileType(extension)) {
            throw new IllegalArgumentException("Invalid file type. Only .txt, .pdf files are supported.");
        }

        // Get play and user
        Play play = playRepository.findById(playId)
            .orElseThrow(() -> new IllegalArgumentException("Play not found with id: " + playId));
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + userId));

        // Delete existing scripts for this play
        List<Script> existingScripts = scriptRepository.findByPlayId(playId);
        for (Script existingScript : existingScripts) {
            try {
                deleteScript(existingScript.getId());
            } catch (Exception e) {
                System.err.println("Error deleting existing script: " + e.getMessage());
                // Continue even if deletion fails
            }
        }

        // Create upload directory if it doesn't exist
        Path playDir = Paths.get(UPLOAD_DIR, playId.toString());
        Files.createDirectories(playDir);

        // Save file
        String filePath = playDir.resolve(fileName).toString();
        Path destination = Paths.get(filePath);
        Files.copy(file.getInputStream(), destination, StandardCopyOption.REPLACE_EXISTING);

        // Create Script entity
        Script script = new Script();
        script.setPlay(play);
        script.setFileName(fileName);
        script.setFilePath(filePath);
        script.setFileSize(file.getSize());
        script.setUploadedBy(user);
        script.setIsParsed(false);

        Script savedScript = scriptRepository.save(script);
        
        // Automatically parse the script after upload to match characters
        // Run in separate transaction so parsing errors don't rollback the upload
        try {
            parseScriptInNewTransaction(savedScript.getId());
        } catch (Exception e) {
            System.err.println("Error auto-parsing script after upload: " + e.getMessage());
            e.printStackTrace();
            // Don't fail the upload if parsing fails, user can parse manually
        }
        
        return savedScript;
    }

    /**
     * Parse an uploaded script in a new transaction
     * Used when called from uploadScript to avoid transaction rollback issues
     */
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.REQUIRES_NEW)
    private Script parseScriptInNewTransaction(Long scriptId) throws IOException {
        return parseScript(scriptId);
    }

    /**
     * Parse an uploaded script
     */
    @Transactional
    public Script parseScript(Long scriptId) throws IOException {
        Script script = scriptRepository.findById(scriptId)
            .orElseThrow(() -> new IllegalArgumentException("Script not found with id: " + scriptId));

        if (script.getIsParsed()) {
            // Delete existing lines if re-parsing
            // For orphan removal to work properly, we need to remove items from the collection
            // before deleting them
            
            // Fetch existing lines
            List<ScriptLine> existingLines = scriptLineRepository.findByScriptIdOrderBySequenceOrderAsc(scriptId);
            if (existingLines != null && !existingLines.isEmpty()) {
                // Load the lines collection to ensure it's initialized
                List<ScriptLine> scriptLines = script.getLines();
                if (scriptLines == null) {
                    scriptLines = new java.util.ArrayList<>();
                    script.setLines(scriptLines);
                }
                
                // Remove each line from the collection first (required for orphan removal)
                // Create a copy to avoid ConcurrentModificationException
                List<ScriptLine> linesToRemove = new java.util.ArrayList<>(existingLines);
                scriptLines.removeAll(linesToRemove);
                
                // Now delete them - orphan removal will handle the actual deletion
                scriptLineRepository.deleteAll(linesToRemove);
                
                // Flush to ensure deletions are processed
                entityManager.flush();
            }
        }

        // Read file
        Path filePath = Paths.get(script.getFilePath());
        if (!Files.exists(filePath)) {
            throw new IOException("Script file not found at: " + script.getFilePath());
        }

        // Parse script (supports .txt and .pdf files)
        String extension = getFileExtension(script.getFileName()).toLowerCase();
        if (!"txt".equals(extension) && !"pdf".equals(extension)) {
            throw new IllegalArgumentException("Unsupported file type. Only .txt and .pdf files can be parsed.");
        }

        try (InputStream fileInputStream = Files.newInputStream(filePath)) {
            List<ScriptLine> lines = parserService.parseScript(fileInputStream, script, script.getPlay(), extension);
            
            // Ensure script lines collection is initialized
            if (script.getLines() == null) {
                script.setLines(new java.util.ArrayList<>());
            }
            
            // Add new lines to the collection
            script.getLines().addAll(lines);
            
            // Save lines (this will persist them and maintain the relationship)
            scriptLineRepository.saveAll(lines);
            script.setIsParsed(true);
            
            // Save script to ensure relationship is persisted
            Script savedScript = scriptRepository.save(script);
            
            // Auto-populate character-scene mappings from parsed script
            // This directly creates CharacterScene entries in the database
            syncCharacterScenesFromScript(savedScript);

            return savedScript;
        }
    }

    /**
     * Re-match script lines to characters based on current character names
     * Useful when character names change or new characters are added
     */
    @Transactional
    public Script rematchCharacters(Long scriptId) {
        Script script = scriptRepository.findById(scriptId)
            .orElseThrow(() -> new IllegalArgumentException("Script not found with id: " + scriptId));

        if (!script.getIsParsed()) {
            throw new IllegalStateException("Script must be parsed before re-matching characters");
        }

        // Get all script lines for this script
        List<ScriptLine> scriptLines = scriptLineRepository.findByScriptIdOrderBySequenceOrderAsc(scriptId);
        if (scriptLines == null || scriptLines.isEmpty()) {
            return script;
        }

        // Get current characters for the play
        List<Character> playCharacters = characterRepository.findByPlayId(script.getPlay().getId());

        // Re-match each line
        System.out.println("=== Re-matching Characters ===");
        System.out.println("Total script lines: " + scriptLines.size());
        System.out.println("Total play characters: " + playCharacters.size());
        playCharacters.forEach(c -> System.out.println("  - Character: " + c.getName() + " (ID: " + c.getId() + ")"));
        
        // Group lines by scene to see what scenes exist
        Map<String, Integer> sceneLineCounts = new HashMap<>();
        for (ScriptLine line : scriptLines) {
            if (line.getScene() != null && !line.getScene().isEmpty()) {
                sceneLineCounts.put(line.getScene(), sceneLineCounts.getOrDefault(line.getScene(), 0) + 1);
            }
        }
        System.out.println("Scenes in script: " + sceneLineCounts.size());
        sceneLineCounts.forEach((scene, count) -> {
            System.out.println("  - Scene: \"" + scene + "\" (" + count + " lines)");
        });
        
        int matchedCount = 0;
        for (ScriptLine line : scriptLines) {
            if (line.getScriptCharacterName() != null && !line.getScriptCharacterName().isEmpty()) {
                System.out.println("Re-matching line with scriptCharacterName: \"" + line.getScriptCharacterName() + "\"");
                // Re-match using the stored script character name
                Character matchedCharacter = parserService.matchCharacterToDatabase(
                    line.getScriptCharacterName(), 
                    playCharacters
                );
                if (matchedCharacter != null) {
                    System.out.println("  -> Matched to character: " + matchedCharacter.getName() + " (ID: " + matchedCharacter.getId() + ")");
                    matchedCount++;
                } else {
                    System.out.println("  -> No match found for: \"" + line.getScriptCharacterName() + "\"");
                }
                line.setCharacter(matchedCharacter);
            } else {
                System.out.println("Skipping line (no scriptCharacterName): scene=\"" + line.getScene() + "\", lineText=\"" + (line.getLineText() != null ? line.getLineText().substring(0, Math.min(50, line.getLineText().length())) : "null") + "\"");
            }
        }
        System.out.println("Matched " + matchedCount + " lines to characters");

        // Save updated lines
        scriptLineRepository.saveAll(scriptLines);
        
        // Re-sync character-scene mappings after re-matching
        // This directly creates CharacterScene entries in the database
        syncCharacterScenesFromScript(script);
        
        return script;
    }

    /**
     * Sync character-scene mappings from parsed script lines
     * Simple approach: iterate through script lines and directly create CharacterScene entries
     * No dictionaries or complex grouping - just scene → character → save to database
     */
    @Transactional
    private void syncCharacterScenesFromScript(Script script) {
        if (!script.getIsParsed() || script.getPlay() == null) {
            return;
        }

        List<ScriptLine> allLines = scriptLineRepository.findByScriptIdOrderBySequenceOrderAsc(script.getId());
        
        System.out.println("=== Syncing Character-Scene Assignments (Simple Direct Approach) ===");
        System.out.println("Total script lines: " + allLines.size());
        System.out.println("Play ID: " + script.getPlay().getId());
        
        // Diagnostic: Show sample of first 20 lines to see what's in the database
        System.out.println("=== Sample Script Lines (first 20) ===");
        for (int i = 0; i < Math.min(20, allLines.size()); i++) {
            ScriptLine line = allLines.get(i);
            System.out.println("Line " + i + ":");
            System.out.println("  sequenceOrder: " + line.getSequenceOrder());
            System.out.println("  scene: \"" + line.getScene() + "\"");
            System.out.println("  lineText: \"" + (line.getLineText() != null ? 
                (line.getLineText().length() > 80 ? line.getLineText().substring(0, 80) + "..." : line.getLineText()) 
                : "null") + "\"");
            System.out.println("  scriptCharacterName: \"" + line.getScriptCharacterName() + "\"");
            System.out.println("  character: " + (line.getCharacter() != null ? line.getCharacter().getName() + " (ID: " + line.getCharacter().getId() + ")" : "null"));
        }
        System.out.println("=== End Sample ===");
        
        // First, remove all non-manual script-based assignments for this play
        // (we'll recreate them from the script)
        List<CharacterScene> existingScriptBased = characterSceneRepository.findByPlayId(script.getPlay().getId())
            .stream()
            .filter(cs -> !cs.isManual())
            .collect(java.util.stream.Collectors.toList());
        
        System.out.println("Removing " + existingScriptBased.size() + " existing script-based assignments");
        characterSceneRepository.deleteAll(existingScriptBased);
        
        int assignmentsCreated = 0;
        
        // Track current scene as we iterate (scene markers set the scene, dialogue lines inherit it)
        String currentScene = null;
        
        // Iterate through script lines and directly create CharacterScene entries
        for (ScriptLine line : allLines) {
            // If this line has a scene set, update current scene
            if (line.getScene() != null && !line.getScene().isEmpty()) {
                currentScene = line.getScene();
                // Skip scene marker lines themselves (they don't have characters)
                continue;
            }
            
            // If no current scene, skip this line
            if (currentScene == null || currentScene.isEmpty()) {
                continue;
            }
            
            // Use current scene for this dialogue line
            String sceneKey = currentScene;
            // If it looks like full text, normalize it
            if (sceneKey.contains(".") && sceneKey.length() > 20) {
                sceneKey = parserService.normalizeSceneKey(sceneKey, line.getAct(), line.getSceneNumber());
            }
            
            // For sceneLabel, use a short descriptive text (max 255 chars for database)
            // Try to find the scene marker line that has the full scene description
            String sceneLabel = currentScene; // Default to scene key
            // Look for the scene marker line (the one that set currentScene) to get the full description
            for (ScriptLine markerLine : allLines) {
                if (markerLine.getScene() != null && markerLine.getScene().equals(currentScene) && 
                    markerLine.getLineText() != null && markerLine.getLineText().length() > 0) {
                    // This is the scene marker line - use its text as label (truncate to 255)
                    String fullLabel = markerLine.getLineText();
                    sceneLabel = fullLabel.length() > 255 ? fullLabel.substring(0, 252) + "..." : fullLabel;
                    break;
                }
            }
            
            // Find the character for this line
            Character character = null;
            
            if (line.getCharacter() != null) {
                // Character already linked
                character = line.getCharacter();
            } else if (line.getScriptCharacterName() != null && !line.getScriptCharacterName().trim().isEmpty()) {
                // Try to match script character name to database character
                List<Character> playCharacters = characterRepository.findByPlayId(script.getPlay().getId());
                character = parserService.matchCharacterToDatabase(line.getScriptCharacterName(), playCharacters);
                if (character != null) {
                    // Link the character to the line for future reference
                    line.setCharacter(character);
                }
            } else {
                // If no scriptCharacterName, try to extract it from lineText
                // This handles cases where character names weren't extracted during parsing
                String lineText = line.getLineText();
                if (lineText != null && !lineText.trim().isEmpty()) {
                    // Try to match patterns like "BERNARDO:" or "BERNARDO" at start of line
                    java.util.regex.Pattern charPattern = java.util.regex.Pattern.compile("^([A-Z][A-Za-z\\s'-]{1,40}?)[:.]\\s*(.*)$");
                    java.util.regex.Matcher matcher = charPattern.matcher(lineText);
                    if (matcher.matches()) {
                        String potentialName = matcher.group(1).trim();
                        List<Character> playCharacters = characterRepository.findByPlayId(script.getPlay().getId());
                        character = parserService.matchCharacterToDatabase(potentialName, playCharacters);
                        if (character != null) {
                            line.setCharacter(character);
                            line.setScriptCharacterName(potentialName);
                            System.out.println("Extracted and matched character \"" + potentialName + "\" from line text");
                        }
                    }
                }
            }
            
            // If we have a character, create CharacterScene entry directly
            if (character != null && character.getId() != null && script.getPlay() != null && script.getPlay().getId() != null && sceneKey != null && !sceneKey.trim().isEmpty()) {
                try {
                    // Check if assignment already exists (shouldn't, since we deleted script-based ones)
                    Optional<CharacterScene> existing = characterSceneRepository
                        .findByCharacterIdAndPlayIdAndSceneKey(character.getId(), script.getPlay().getId(), sceneKey);
                    
                    if (existing.isEmpty()) {
                        // Ensure we have valid entities with IDs - reload from database to ensure they're managed
                        Play play = playRepository.findById(script.getPlay().getId())
                            .orElse(null);
                        if (play == null) {
                            System.err.println("ERROR: Play not found in database with ID: " + script.getPlay().getId());
                            continue;
                        }
                        
                        Character managedCharacter = characterRepository.findById(character.getId())
                            .orElse(null);
                        if (managedCharacter == null) {
                            System.err.println("ERROR: Character not found in database with ID: " + character.getId());
                            continue;
                        }
                        
                        // Ensure sceneLabel is not longer than 255 characters (database limit)
                        String finalSceneLabel = sceneLabel != null && !sceneLabel.trim().isEmpty() 
                            ? sceneLabel.trim() 
                            : sceneKey.trim();
                        if (finalSceneLabel.length() > 255) {
                            finalSceneLabel = finalSceneLabel.substring(0, 252) + "...";
                        }
                        
                        // Ensure sceneKey is not longer than 255 characters
                        String finalSceneKey = sceneKey.trim();
                        if (finalSceneKey.length() > 255) {
                            finalSceneKey = finalSceneKey.substring(0, 255);
                        }
                        
                        CharacterScene characterScene = new CharacterScene(
                            managedCharacter, 
                            play, 
                            finalSceneKey,
                            finalSceneLabel,
                            false // isManual = false (script-based)
                        );
                        
                        try {
                            characterSceneRepository.save(characterScene);
                            assignmentsCreated++;
                            System.out.println("Created: Scene \"" + sceneKey + "\" → Character \"" + managedCharacter.getName() + "\" (ID: " + managedCharacter.getId() + ")");
                        } catch (Exception saveException) {
                            System.err.println("ERROR saving CharacterScene: " + saveException.getMessage());
                            System.err.println("  Character ID: " + managedCharacter.getId());
                            System.err.println("  Play ID: " + play.getId());
                            System.err.println("  Scene Key: \"" + sceneKey + "\"");
                            saveException.printStackTrace();
                        }
                    } else {
                        System.out.println("Already exists: Scene \"" + sceneKey + "\" → Character \"" + character.getName() + "\"");
                    }
                } catch (Exception e) {
                    System.err.println("Error creating CharacterScene for character " + character.getName() + " in scene " + sceneKey + ": " + e.getMessage());
                    e.printStackTrace();
                }
            } else {
                if (character == null) {
                    System.out.println("No character found for line in scene \"" + sceneKey + "\" (scriptCharacterName: \"" + line.getScriptCharacterName() + "\", character linked: " + (line.getCharacter() != null) + ")");
                } else if (character.getId() == null) {
                    System.err.println("Character has null ID: " + character.getName());
                } else if (script.getPlay() == null || script.getPlay().getId() == null) {
                    System.err.println("Script has null play or play ID");
                } else if (sceneKey == null || sceneKey.trim().isEmpty()) {
                    System.err.println("Scene key is null or empty");
                }
            }
        }
        
        // Save any updated lines that were matched
        scriptLineRepository.saveAll(allLines.stream()
            .filter(line -> line.getCharacter() != null && line.getId() != null)
            .collect(java.util.stream.Collectors.toList()));
        
        System.out.println("=== Character-Scene Sync Complete ===");
        System.out.println("Total assignments created: " + assignmentsCreated);
    }

    public List<Script> findByPlayId(Long playId) {
        return scriptRepository.findByPlayId(playId);
    }

    public Optional<Script> findById(Long id) {
        return scriptRepository.findById(id);
    }

    public List<ScriptLine> getScriptLines(Long scriptId) {
        return scriptLineRepository.findByScriptIdOrderBySequenceOrderAsc(scriptId);
    }

    /**
     * Get unique scenes from a script
     * Returns a list of scene identifiers with their full text
     */
    public List<Map<String, Object>> getScenes(Long scriptId) {
        List<ScriptLine> lines = scriptLineRepository.findByScriptIdOrderBySequenceOrderAsc(scriptId);
        return lines.stream()
            .filter(line -> line.getScene() != null && !line.getScene().isEmpty() && line.getCharacter() == null)
            .map(line -> {
                Map<String, Object> sceneInfo = new java.util.HashMap<>();
                // "text" is the normalized scene key (e.g., "Scene I") - used for matching
                sceneInfo.put("text", line.getScene());
                // "lineText" is the full descriptive text (e.g., "Scene I. Elsinore. A platform before the Castle.") - used for display
                sceneInfo.put("lineText", line.getLineText());
                sceneInfo.put("sequenceOrder", line.getSequenceOrder());
                return sceneInfo;
            })
            .distinct()
            .sorted((a, b) -> Integer.compare(
                (Integer) a.get("sequenceOrder"),
                (Integer) b.get("sequenceOrder")
            ))
            .collect(Collectors.toList());
    }

    /**
     * Get script lines filtered by scene
     */
    public List<ScriptLine> getScriptLinesByScene(Long scriptId, String scene) {
        List<ScriptLine> allLines = scriptLineRepository.findByScriptIdOrderBySequenceOrderAsc(scriptId);
        return allLines.stream()
            .filter(line -> scene == null || scene.equals(line.getScene()))
            .collect(Collectors.toList());
    }

    @Transactional
    public void deleteScript(Long id) throws IOException {
        Script script = scriptRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Script not found with id: " + id));

        // Before deleting, clear references from Productions that have this script selected
        List<com.valentino.rehearsalmanager.model.Production> productionsWithScript = productionRepository.findBySelectedScriptId(id);

        System.out.println("Found " + productionsWithScript.size() + " productions referencing script " + id);
        for (com.valentino.rehearsalmanager.model.Production production : productionsWithScript) {
            System.out.println("Clearing selectedScript from production " + production.getId() + " (code: " + production.getCode() + ")");
            production.setSelectedScript(null);
            productionRepository.save(production);
        }
        
        // Before deleting, clear references from StageLayouts that reference this script
        List<com.valentino.rehearsalmanager.model.StageLayout> layoutsWithScript = stageLayoutRepository.findByScriptId(id);
        
        System.out.println("Found " + layoutsWithScript.size() + " stage layouts referencing script " + id);
        for (com.valentino.rehearsalmanager.model.StageLayout layout : layoutsWithScript) {
            System.out.println("Clearing script from stage layout " + layout.getId() + " (scene: " + layout.getSceneKey() + ")");
            layout.setScript(null);
            stageLayoutRepository.save(layout);
        }
        
        // Flush to ensure all updates are persisted before script deletion
        entityManager.flush();

        // Delete file
        Path filePath = Paths.get(script.getFilePath());
        if (Files.exists(filePath)) {
            Files.delete(filePath);
        }

        // Delete from database (cascade will delete lines)
        scriptRepository.delete(script);
    }

    private String getFileExtension(String fileName) {
        int lastDot = fileName.lastIndexOf('.');
        return lastDot > 0 ? fileName.substring(lastDot + 1) : "";
    }

    private boolean isValidFileType(String extension) {
        return "txt".equals(extension) || "pdf".equals(extension);
    }

    /**
     * Sync character-scene assignments for all parsed scripts of a play
     * This ensures that character-scene assignments exist in the database
     * Useful for existing scripts that were parsed before normalization changes
     */
    @Transactional
    public void syncAllCharacterScenesForPlay(Long playId) {
        List<Script> scripts = scriptRepository.findByPlayId(playId);
        System.out.println("=== Syncing Character-Scene Assignments for All Scripts ===");
        System.out.println("Play ID: " + playId);
        System.out.println("Found " + scripts.size() + " scripts for this play");
        
        for (Script script : scripts) {
            if (script.getIsParsed() != null && script.getIsParsed()) {
                System.out.println("Syncing script ID: " + script.getId() + " (file: " + script.getFileName() + ")");
                try {
                    syncCharacterScenesFromScript(script);
                    System.out.println("Successfully synced character-scene assignments for script " + script.getId());
                } catch (Exception e) {
                    System.err.println("Error syncing character-scene assignments for script " + script.getId() + ": " + e.getMessage());
                    e.printStackTrace();
                }
            } else {
                System.out.println("Skipping script ID: " + script.getId() + " (not parsed)");
            }
        }
        System.out.println("=== Character-Scene Sync Complete ===");
    }

}
