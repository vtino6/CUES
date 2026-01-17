package com.valentino.rehearsalmanager.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.valentino.rehearsalmanager.model.Character;
import com.valentino.rehearsalmanager.model.CharacterScene;
import com.valentino.rehearsalmanager.model.Play;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.model.Script;
import com.valentino.rehearsalmanager.model.ScriptLine;
import com.valentino.rehearsalmanager.repository.CharacterRepository;
import com.valentino.rehearsalmanager.repository.CharacterSceneRepository;
import com.valentino.rehearsalmanager.repository.PlayRepository;
import com.valentino.rehearsalmanager.repository.ScriptLineRepository;
import com.valentino.rehearsalmanager.repository.ScriptRepository;

@Service
public class CharacterSceneService {

    private final CharacterSceneRepository characterSceneRepository;
    private final CharacterRepository characterRepository;
    private final PlayRepository playRepository;
    private final ScriptRepository scriptRepository;
    private final ScriptLineRepository scriptLineRepository;

    public CharacterSceneService(
            CharacterSceneRepository characterSceneRepository,
            CharacterRepository characterRepository,
            PlayRepository playRepository,
            ScriptRepository scriptRepository,
            ScriptLineRepository scriptLineRepository) {
        this.characterSceneRepository = characterSceneRepository;
        this.characterRepository = characterRepository;
        this.playRepository = playRepository;
        this.scriptRepository = scriptRepository;
        this.scriptLineRepository = scriptLineRepository;
    }

    @Transactional
    public List<CharacterScene> getCharactersForScene(Long playId, String sceneKey) {
        System.out.println("=== CharacterSceneService.getCharactersForScene ===");
        System.out.println("Play ID: " + playId);
        System.out.println("Scene Key (requested): \"" + sceneKey + "\"");
        System.out.println("Scene Key length: " + (sceneKey != null ? sceneKey.length() : 0));
        
        List<CharacterScene> allForPlay = characterSceneRepository.findByPlayId(playId);
        System.out.println("Total character-scene assignments for play " + playId + ": " + allForPlay.size());
        
        // Log all scene keys for this play
        System.out.println("All scene keys in database for this play:");
        allForPlay.forEach(cs -> {
            System.out.println("  - Scene Key: \"" + cs.getSceneKey() + "\" (length: " + cs.getSceneKey().length() + ")");
            System.out.println("    Character: " + (cs.getCharacter() != null ? cs.getCharacter().getName() : "null") + " (ID: " + (cs.getCharacter() != null ? cs.getCharacter().getId() : "null") + ")");
            System.out.println("    Scene Label: \"" + cs.getSceneLabel() + "\"");
            System.out.println("    Match: " + (cs.getSceneKey().equals(sceneKey) ? "YES" : "NO"));
        });
        
        List<CharacterScene> result = characterSceneRepository.findByPlayIdAndSceneKey(playId, sceneKey);
        System.out.println("Matched character-scene assignments: " + result.size());
        result.forEach(cs -> {
            System.out.println("  - Character: " + (cs.getCharacter() != null ? cs.getCharacter().getName() : "null") + " (ID: " + (cs.getCharacter() != null ? cs.getCharacter().getId() : "null") + ")");
        });
        System.out.println("================================================");
        
        return result;
    }

    @Transactional
    public Set<Long> getCharacterIdsForScene(Long playId, String sceneKey) {
        return characterSceneRepository.findByPlayIdAndSceneKey(playId, sceneKey)
                .stream()
                .map(cs -> cs.getCharacter().getId())
                .collect(Collectors.toSet());
    }

    @Transactional(readOnly = true)
    public List<CharacterScene> getAllCharacterScenesForPlay(Long playId) {
        return characterSceneRepository.findByPlayId(playId);
    }

    @Transactional
    public CharacterScene assignCharacterToScene(Long characterId, Long playId, String sceneKey, String sceneLabel, User actor) {
        // Allow null actor for auto-assignment from script parsing
        if (actor != null) {
            ensureCanEdit(actor);
        }
        
        Character character = characterRepository.findById(characterId)
                .orElseThrow(() -> new IllegalArgumentException("Character not found"));
        
        Play play = playRepository.findById(playId)
                .orElseThrow(() -> new IllegalArgumentException("Play not found"));
        
        if (!character.getPlay().getId().equals(playId)) {
            throw new IllegalArgumentException("Character does not belong to this play");
        }

        // Check if already exists
        Optional<CharacterScene> existing = characterSceneRepository
                .findByCharacterIdAndPlayIdAndSceneKey(characterId, playId, sceneKey);
        
        if (existing.isPresent()) {
            return existing.get();
        }

        // isManual = true only if actor is provided (manual assignment), false for auto-assignment
        CharacterScene characterScene = new CharacterScene(character, play, sceneKey, sceneLabel, actor != null);
        return characterSceneRepository.save(characterScene);
    }

    @Transactional
    public void removeCharacterFromScene(Long characterId, Long playId, String sceneKey, User actor) {
        ensureCanEdit(actor);
        characterSceneRepository.deleteByCharacterIdAndPlayIdAndSceneKey(characterId, playId, sceneKey);
    }

    /**
     * @deprecated This method is no longer used. CharacterScene entries are now created directly
     * during script parsing without using Sets or Maps. See ScriptService.syncCharacterScenesFromScript()
     */
    @Deprecated
    @Transactional
    public void syncFromScriptLines(Long playId, String sceneKey, String sceneLabel, Set<Long> characterIds) {
        // This method is kept for backward compatibility but is no longer used
        // The new approach directly creates CharacterScene entries in ScriptService
        throw new UnsupportedOperationException("This method is deprecated. Use direct CharacterScene creation instead.");
    }

    /**
     * @deprecated This complex auto-matching method is no longer used.
     * CharacterScene entries are now created directly during script parsing.
     * See ScriptService.syncCharacterScenesFromScript() for the simpler approach.
     */
    @Deprecated
    @Transactional
    public void autoMatchAllCharactersForPlay(Long playId) {
        throw new UnsupportedOperationException("This method is deprecated. Character-scene assignments are now created directly during script parsing.");
    }

    private void ensureCanEdit(User actor) {
        if (actor == null) {
            throw new IllegalArgumentException("User not authenticated");
        }
        boolean canEdit = actor.hasRole("DIRECTOR") || actor.hasRole("ADMIN")
                || actor.hasPrivilege("MANAGE_REHEARSALS");
        if (!canEdit) {
            throw new SecurityException("You do not have permission to modify character-scene assignments");
        }
    }
}

