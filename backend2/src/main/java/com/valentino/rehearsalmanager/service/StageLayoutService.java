package com.valentino.rehearsalmanager.service;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.valentino.rehearsalmanager.dto.StageLayoutResponse;
import com.valentino.rehearsalmanager.dto.StageLayoutUpdateRequest;
import com.valentino.rehearsalmanager.dto.StagePositionRequest;
import com.valentino.rehearsalmanager.dto.StagePositionResponse;
import com.valentino.rehearsalmanager.model.Character;
import com.valentino.rehearsalmanager.model.Play;
import com.valentino.rehearsalmanager.model.Script;
import com.valentino.rehearsalmanager.model.Production;
import com.valentino.rehearsalmanager.model.StageLayout;
import com.valentino.rehearsalmanager.model.StagePosition;
import com.valentino.rehearsalmanager.model.StageZone;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.repository.CharacterRepository;
import com.valentino.rehearsalmanager.repository.ProductionRepository;
import com.valentino.rehearsalmanager.repository.StageLayoutRepository;
import com.valentino.rehearsalmanager.repository.StagePositionRepository;
import com.valentino.rehearsalmanager.repository.UserRepository;

@Service
public class StageLayoutService {

    private final StageLayoutRepository stageLayoutRepository;
    private final StagePositionRepository stagePositionRepository;
    private final ProductionRepository productionRepository;
    private final ScriptService scriptService;
    private final CharacterRepository characterRepository;
    private final UserRepository userRepository;

    public StageLayoutService(
            StageLayoutRepository stageLayoutRepository,
            StagePositionRepository stagePositionRepository,
            ProductionRepository productionRepository,
            ScriptService scriptService,
            CharacterRepository characterRepository,
            UserRepository userRepository) {
        this.stageLayoutRepository = stageLayoutRepository;
        this.stagePositionRepository = stagePositionRepository;
        this.productionRepository = productionRepository;
        this.scriptService = scriptService;
        this.characterRepository = characterRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public List<StageLayoutResponse> getLayoutsForProduction(Long productionId) {
        Production production = requireProduction(productionId);
        Script script = requireSelectedScript(production);

        // Ensure layouts exist for each scene in the script
        ensureLayoutsForScenes(production, script);

        return stageLayoutRepository.findByProductionIdOrderBySceneOrderAsc(productionId).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public StageLayoutResponse getLayoutForScene(Long productionId, String sceneKey) {
        Production production = requireProduction(productionId);
        Script script = requireSelectedScript(production);
        ensureLayoutsForScenes(production, script);

        StageLayout layout = stageLayoutRepository.findByProductionIdAndSceneKey(productionId, sceneKey)
                .orElseThrow(() -> new IllegalArgumentException("Scene not found for production"));
        return toResponse(layout);
    }

    @Transactional
    public StageLayoutResponse updateLayout(Long layoutId, StageLayoutUpdateRequest request, User actor) {
        ensureCanEdit(actor);
        StageLayout layout = stageLayoutRepository.findById(layoutId)
                .orElseThrow(() -> new IllegalArgumentException("Stage layout not found"));

        if (request.getIncludeThrust() != null) {
            layout.setIncludeThrust(request.getIncludeThrust());
        }
        if (request.getIncludeWings() != null) {
            layout.setIncludeWings(request.getIncludeWings());
        }
        if (request.getPreset() != null) {
            layout.setPreset(request.getPreset());
        }

        StageLayout saved = stageLayoutRepository.save(layout);
        return toResponse(saved);
    }

    @Transactional
    public StagePositionResponse createPosition(Long layoutId, StagePositionRequest request, User actor) {
        ensureCanEdit(actor);
        StageLayout layout = stageLayoutRepository.findById(layoutId)
                .orElseThrow(() -> new IllegalArgumentException("Stage layout not found"));

        StagePosition position = new StagePosition();
        position.setLayout(layout);
        applyPositionData(position, request, layout.getPlay());
        StagePosition saved = stagePositionRepository.save(position);
        return toResponse(saved);
    }

    @Transactional
    public StagePositionResponse updatePosition(Long positionId, StagePositionRequest request, User actor) {
        ensureCanEdit(actor);
        StagePosition position = stagePositionRepository.findById(positionId)
                .orElseThrow(() -> new IllegalArgumentException("Stage position not found"));

        applyPositionData(position, request, position.getLayout().getPlay());
        StagePosition saved = stagePositionRepository.save(position);
        return toResponse(saved);
    }

    @Transactional
    public void deletePosition(Long positionId, User actor) {
        ensureCanEdit(actor);
        if (!stagePositionRepository.existsById(positionId)) {
            throw new IllegalArgumentException("Stage position not found");
        }
        stagePositionRepository.deleteById(positionId);
    }

    private void applyPositionData(StagePosition position, StagePositionRequest request, Play play) {
        if (request.getZone() == null) {
            throw new IllegalArgumentException("Zone is required");
        }
        position.setZone(request.getZone());
        position.setLabel(request.getLabel());
        position.setOffsetX(Optional.ofNullable(request.getOffsetX()).orElse(0.0));
        position.setOffsetY(Optional.ofNullable(request.getOffsetY()).orElse(0.0));
        position.setNotes(request.getNotes());
        position.setColorHex(request.getColorHex());
        position.setDisplayOrder(Optional.ofNullable(request.getDisplayOrder()).orElse(0));

        if (request.getCharacterId() != null) {
            Character character = characterRepository.findById(request.getCharacterId())
                    .orElseThrow(() -> new IllegalArgumentException("Character not found"));
            if (!character.getPlay().getId().equals(play.getId())) {
                throw new IllegalArgumentException("Character does not belong to this play");
            }
            position.setCharacter(character);
        } else {
            position.setCharacter(null);
        }

        if (request.getUserId() != null) {
            User user = userRepository.findById(request.getUserId())
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));
            position.setUser(user);
        } else {
            position.setUser(null);
        }
    }

    private void ensureLayoutsForScenes(Production production, Script script) {
        List<Map<String, Object>> scenes = scriptService.getScenes(script.getId());
        if (scenes == null || scenes.isEmpty()) {
            return;
        }

        for (int i = 0; i < scenes.size(); i++) {
            Map<String, Object> scene = scenes.get(i);
            // "text" is the normalized scene key (e.g., "Scene I") - used for matching
            String sceneKey = (String) scene.get("text");
            if (sceneKey == null) {
                sceneKey = "Scene " + (i + 1);
            }
            // "lineText" is the full descriptive text (e.g., "Scene I. Elsinore. A platform before the Castle.") - used for display
            String sceneLabel = (String) scene.get("lineText");
            if (sceneLabel == null || sceneLabel.trim().isEmpty()) {
                sceneLabel = sceneKey; // Fallback to key if no descriptive text
            }

            StageLayout layout = stageLayoutRepository.findByProductionIdAndSceneKey(production.getId(), sceneKey)
                    .orElse(null);
            if (layout == null) {
                layout = new StageLayout();
                layout.setProduction(production);
                // Get the first play from the production (productions can have multiple plays)
                Play play = production.getPlays() != null && !production.getPlays().isEmpty() 
                    ? production.getPlays().get(0) 
                    : null;
                if (play == null) {
                    throw new IllegalArgumentException("Production must have at least one play");
                }
                layout.setPlay(play);
                layout.setScript(script);
                layout.setSceneKey(sceneKey); // Normalized key for matching
                layout.setSceneLabel(sceneLabel); // Full descriptive text for display
                layout.setSceneOrder(
                        scene.containsKey("sequenceOrder")
                                ? (Integer) scene.get("sequenceOrder")
                                : i * 100);
                stageLayoutRepository.save(layout);
            }
        }
    }

    private StageLayoutResponse toResponse(StageLayout layout) {
        StageLayoutResponse response = new StageLayoutResponse();
        response.setLayoutId(layout.getId());
        response.setProductionId(layout.getProduction().getId());
        response.setPlayId(layout.getPlay().getId());
        response.setScriptId(layout.getScript() != null ? layout.getScript().getId() : null);
        response.setSceneKey(layout.getSceneKey());
        response.setSceneLabel(layout.getSceneLabel());
        response.setSceneOrder(layout.getSceneOrder());
        response.setIncludeThrust(layout.isIncludeThrust());
        response.setIncludeWings(layout.isIncludeWings());
        response.setPreset(layout.getPreset());

        List<StagePositionResponse> positions = layout.getPositions().stream()
                .sorted(Comparator.comparing(StagePosition::getDisplayOrder))
                .map(this::toResponse)
                .collect(Collectors.toList());
        response.setPositions(positions);
        return response;
    }

    private StagePositionResponse toResponse(StagePosition position) {
        StagePositionResponse response = new StagePositionResponse();
        response.setId(position.getId());
        response.setLabel(position.getLabel());
        response.setZone(position.getZone());
        response.setOffsetX(position.getOffsetX());
        response.setOffsetY(position.getOffsetY());
        response.setNotes(position.getNotes());
        response.setColorHex(position.getColorHex());
        response.setDisplayOrder(position.getDisplayOrder());

        if (position.getCharacter() != null) {
            response.setCharacterId(position.getCharacter().getId());
            response.setCharacterName(position.getCharacter().getName());
        }
        if (position.getUser() != null) {
            response.setUserId(position.getUser().getId());
            response.setUserDisplayName(position.getUser().getName() + " " + position.getUser().getLast());
        }
        return response;
    }

    private Production requireProduction(Long productionId) {
        return productionRepository.findById(productionId)
                .orElseThrow(() -> new IllegalArgumentException("Production not found"));
    }

    private Script requireSelectedScript(Production production) {
        Script script = production.getSelectedScript();
        if (script == null) {
            throw new IllegalStateException("Production does not have a selected script");
        }
        if (!Boolean.TRUE.equals(script.getIsParsed())) {
            throw new IllegalStateException("Script must be parsed to generate stage layouts");
        }
        return script;
    }

    private void ensureCanEdit(User actor) {
        if (actor == null) {
            throw new IllegalArgumentException("User not authenticated");
        }
        boolean canEdit = actor.hasRole("DIRECTOR") || actor.hasRole("ADMIN")
                || actor.hasPrivilege("MANAGE_REHEARSALS");
        if (!canEdit) {
            throw new SecurityException("You do not have permission to modify stage layouts");
        }
    }
}

