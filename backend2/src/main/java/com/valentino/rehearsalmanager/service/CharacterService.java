package com.valentino.rehearsalmanager.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.valentino.rehearsalmanager.model.Character;
import com.valentino.rehearsalmanager.model.Play;
import com.valentino.rehearsalmanager.model.Script;
import com.valentino.rehearsalmanager.model.ScriptLine;
import com.valentino.rehearsalmanager.repository.CharacterRepository;
import com.valentino.rehearsalmanager.repository.PlayRepository;
import com.valentino.rehearsalmanager.repository.ScriptLineRepository;
import com.valentino.rehearsalmanager.repository.ScriptRepository;
import com.valentino.rehearsalmanager.service.CharacterSceneService;

@Service
public class CharacterService {

    private final CharacterRepository characterRepository;
    private final PlayRepository playRepository;
    private final ScriptLineRepository scriptLineRepository;
    private final ScriptRepository scriptRepository;
    private final CharacterSceneService characterSceneService;

    public CharacterService(CharacterRepository characterRepository, PlayRepository playRepository, 
            ScriptLineRepository scriptLineRepository, ScriptRepository scriptRepository,
            CharacterSceneService characterSceneService) {
        this.characterRepository = characterRepository;
        this.playRepository = playRepository;
        this.scriptLineRepository = scriptLineRepository;
        this.scriptRepository = scriptRepository;
        this.characterSceneService = characterSceneService;
    }

    public List<Character> findAll() {
        return characterRepository.findAllWithRelations();
    }

    public Optional<Character> findById(Long id) {
        return characterRepository.findById(id);
    }

    public Character save(Character character) {
        System.out.println("CharacterService.save() called");
        System.out.println("Character name: " + character.getName());
        System.out.println("Character play before processing: " + (character.getPlay() != null ? "Play ID: " + character.getPlay().getId() : "null"));
        
        // If play is provided with just an ID, load the full Play entity
        if (character.getPlay() != null && character.getPlay().getId() != null) {
            Long playId = character.getPlay().getId();
            System.out.println("Loading Play with ID: " + playId);
            Play play = playRepository.findById(playId)
                .orElseThrow(() -> new IllegalArgumentException("Play not found with id: " + playId));
            System.out.println("Loaded Play: " + play.getTitle() + " (ID: " + play.getId() + ")");
            character.setPlay(play);
        } else {
            System.out.println("WARNING: Character has no play relationship!");
        }
        
        Character saved = characterRepository.save(character);
        System.out.println("Saved character ID: " + saved.getId() + ", Play ID: " + (saved.getPlay() != null ? saved.getPlay().getId() : "null"));
        
        // Auto-match new character to scenes based on script lines
        if (saved.getPlay() != null) {
            autoMatchCharacterToScenes(saved);
        }
        
        return saved;
    }

    /**
     * Automatically match a newly created character to scenes based on script character names
     * Uses the same scene tracking logic as syncCharacterScenesFromScript
     */
    @Transactional
    private void autoMatchCharacterToScenes(Character character) {
        if (character.getPlay() == null || character.getName() == null) {
            return;
        }

        Long playId = character.getPlay().getId();
        String characterName = character.getName().trim().toLowerCase();

        System.out.println("=== Auto-matching new character to scenes ===");
        System.out.println("Character: " + character.getName() + " (ID: " + character.getId() + ")");
        System.out.println("Play ID: " + playId);

        // Get all parsed scripts for this play
        List<Script> scripts = scriptRepository.findByPlayId(playId);
        
        Map<String, String> sceneToLabel = new java.util.HashMap<>();
        
        for (Script script : scripts) {
            if (!script.getIsParsed()) {
                continue;
            }
            
            List<ScriptLine> scriptLines = scriptLineRepository
                .findByScriptIdOrderBySequenceOrderAsc(script.getId());
            
            // Track current scene as we iterate (same logic as sync method)
            String currentScene = null;
            
            for (ScriptLine line : scriptLines) {
                // If this line has a scene set, update current scene
                if (line.getScene() != null && !line.getScene().isEmpty()) {
                    currentScene = line.getScene();
                    // Store scene label from the scene marker line
                    if (line.getLineText() != null && !line.getLineText().isEmpty()) {
                        String sceneLabel = line.getLineText();
                        // Truncate to 255 chars for database
                        if (sceneLabel.length() > 255) {
                            sceneLabel = sceneLabel.substring(0, 252) + "...";
                        }
                        sceneToLabel.putIfAbsent(currentScene, sceneLabel);
                    } else {
                        sceneToLabel.putIfAbsent(currentScene, currentScene);
                    }
                    continue; // Skip scene marker lines themselves
                }
                
                // If no current scene, skip this line
                if (currentScene == null || currentScene.isEmpty()) {
                    continue;
                }
                
                // Check if script character name matches this character
                String scriptCharName = line.getScriptCharacterName();
                if (scriptCharName != null && !scriptCharName.trim().isEmpty()) {
                    String normalizedScriptName = scriptCharName.trim().toLowerCase();
                    
                    // Match if names are similar (using same logic as parser)
                    boolean matches = normalizedScriptName.equals(characterName) ||
                        normalizedScriptName.contains(characterName) ||
                        characterName.contains(normalizedScriptName);
                    
                    // Also check if the line already has this character linked
                    if (!matches && line.getCharacter() != null && 
                        line.getCharacter().getId().equals(character.getId())) {
                        matches = true;
                    }
                    
                    if (matches) {
                        String sceneKey = currentScene;
                        String sceneLabel = sceneToLabel.getOrDefault(sceneKey, sceneKey);
                        
                        // Assign character to scene (only if not already exists)
                        try {
                            characterSceneService.assignCharacterToScene(
                                character.getId(),
                                playId,
                                sceneKey,
                                sceneLabel,
                                null // No user required for auto-assignment
                            );
                            System.out.println("Auto-assigned character \"" + character.getName() + "\" to scene \"" + sceneKey + "\"");
                        } catch (Exception e) {
                            // Ignore if already exists or other errors
                            System.out.println("Could not auto-assign character to scene \"" + sceneKey + "\": " + e.getMessage());
                        }
                    }
                }
            }
        }
        
        System.out.println("=== Auto-matching complete ===");
    }

    @Transactional
    public void deleteById(Long id) {
        Character character = characterRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException("Character not found with id: " + id));

        // Check if character is referenced in script lines
        List<com.valentino.rehearsalmanager.model.ScriptLine> scriptLines = scriptLineRepository.findByCharacterId(id);
        if (scriptLines != null && !scriptLines.isEmpty()) {
            // Set character to null in script lines (they become stage directions)
            for (com.valentino.rehearsalmanager.model.ScriptLine line : scriptLines) {
                line.setCharacter(null);
            }
            scriptLineRepository.saveAll(scriptLines);
        }

        // Delete the character (assignments will be cascade deleted due to orphanRemoval)
        characterRepository.delete(character);
    }

}
