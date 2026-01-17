package com.valentino.rehearsalmanager.service;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.valentino.rehearsalmanager.dto.StageMappingItemRequest;
import com.valentino.rehearsalmanager.dto.StageMappingItemResponse;
import com.valentino.rehearsalmanager.dto.StageMappingResponse;
import com.valentino.rehearsalmanager.dto.StageMappingUpdateRequest;
import com.valentino.rehearsalmanager.model.Character;
import com.valentino.rehearsalmanager.model.StageLayout;
import com.valentino.rehearsalmanager.model.StageMapping;
import com.valentino.rehearsalmanager.model.StageMappingItem;
import com.valentino.rehearsalmanager.model.StageMappingItemType;
import com.valentino.rehearsalmanager.model.User;
import com.valentino.rehearsalmanager.repository.CharacterRepository;
import com.valentino.rehearsalmanager.repository.StageLayoutRepository;
import com.valentino.rehearsalmanager.repository.StageMappingRepository;
import com.valentino.rehearsalmanager.repository.UserRepository;

@Service
public class StageMappingService {

    private final StageMappingRepository stageMappingRepository;
    private final StageLayoutRepository stageLayoutRepository;
    private final StageLayoutService stageLayoutService;
    private final CharacterRepository characterRepository;
    private final UserRepository userRepository;
    private final ProductionPermissionService productionPermissionService;

    public StageMappingService(
            StageMappingRepository stageMappingRepository,
            StageLayoutRepository stageLayoutRepository,
            StageLayoutService stageLayoutService,
            CharacterRepository characterRepository,
            UserRepository userRepository,
            ProductionPermissionService productionPermissionService) {
        this.stageMappingRepository = stageMappingRepository;
        this.stageLayoutRepository = stageLayoutRepository;
        this.stageLayoutService = stageLayoutService;
        this.characterRepository = characterRepository;
        this.userRepository = userRepository;
        this.productionPermissionService = productionPermissionService;
    }

    @Transactional
    public StageMappingResponse getMapping(Long productionId, String sceneKey, User user) {
        // Check if user can view this production
        if (user != null && !productionPermissionService.canViewProduction(user, productionId)) {
            throw new SecurityException("You do not have permission to view mapping for this production");
        }
        
        StageLayout layout = requireLayout(productionId, sceneKey);
        StageMapping mapping = stageMappingRepository.findByProductionIdAndSceneKey(productionId, sceneKey)
                .orElseGet(() -> stageMappingRepository.save(new StageMapping(
                        layout.getProduction(),
                        layout,
                        layout.getSceneKey(),
                        layout.getSceneLabel())));
        return toResponse(mapping);
    }

    @Transactional
    public StageMappingResponse updateMapping(Long productionId, String sceneKey,
            StageMappingUpdateRequest request, User actor) {
        // Check if user can manage this production
        if (!productionPermissionService.canManageProduction(actor, productionId)) {
            throw new SecurityException("You do not have permission to modify mapping items for this production");
        }
        StageLayout layout = requireLayout(productionId, sceneKey);
        StageMapping mapping = stageMappingRepository.findByProductionIdAndSceneKey(productionId, sceneKey)
                .orElseGet(() -> new StageMapping(layout.getProduction(), layout, layout.getSceneKey(), layout.getSceneLabel()));

        mapping.getItems().clear();

        if (request.getItems() != null) {
            for (StageMappingItemRequest itemRequest : request.getItems()) {
                StageMappingItem item = new StageMappingItem();
                item.setMapping(mapping);
                applyItemData(item, itemRequest);
                mapping.getItems().add(item);
            }
        }

        StageMapping saved = stageMappingRepository.save(mapping);
        
        return toResponse(saved);
    }

    private void applyItemData(StageMappingItem item, StageMappingItemRequest request) {
        StageMappingItemType type = request.getType() != null ? request.getType() : StageMappingItemType.NOTE;
        item.setType(type);
        item.setZone(request.getZone());
        item.setTargetZone(request.getTargetZone());
        item.setEdgePosition(request.getEdgePosition());
        item.setAnchorKey(request.getAnchorKey());
        item.setOffsetX(request.getOffsetX());
        item.setOffsetY(request.getOffsetY());
        item.setLabel(request.getLabel());
        item.setNotes(request.getNotes());
        item.setColorHex(request.getColorHex());
        item.setDisplayOrder(request.getDisplayOrder() != null ? request.getDisplayOrder() : 0);

        if (request.getCharacterId() != null) {
            Character character = characterRepository.findById(request.getCharacterId())
                    .orElseThrow(() -> new IllegalArgumentException("Character not found"));
            item.setCharacter(character);
        } else {
            item.setCharacter(null);
        }

        if (request.getUserId() != null) {
            User user = userRepository.findById(request.getUserId())
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));
            item.setUser(user);
        } else {
            item.setUser(null);
        }
    }

    private StageLayout requireLayout(Long productionId, String sceneKey) {
        return stageLayoutRepository.findByProductionIdAndSceneKey(productionId, sceneKey)
                .orElseGet(() -> {
                    stageLayoutService.getLayoutForScene(productionId, sceneKey);
                    return stageLayoutRepository.findByProductionIdAndSceneKey(productionId, sceneKey)
                            .orElseThrow(() -> new IllegalArgumentException("Stage layout not found for scene"));
                });
    }

    private StageMappingResponse toResponse(StageMapping mapping) {
        StageMappingResponse response = new StageMappingResponse();
        response.setMappingId(mapping.getId());
        response.setProductionId(mapping.getProduction().getId());
        response.setLayoutId(mapping.getLayout().getId());
        response.setSceneKey(mapping.getSceneKey());
        response.setSceneLabel(mapping.getSceneLabel());

        List<StageMappingItemResponse> items = mapping.getItems().stream()
                .sorted(Comparator.comparing(item -> item.getDisplayOrder() != null ? item.getDisplayOrder() : 0))
                .map(this::toItemResponse)
                .collect(Collectors.toList());
        response.setItems(items);
        return response;
    }

    private StageMappingItemResponse toItemResponse(StageMappingItem item) {
        StageMappingItemResponse response = new StageMappingItemResponse();
        response.setId(item.getId());
        response.setType(item.getType());
        response.setZone(item.getZone());
        response.setTargetZone(item.getTargetZone());
        response.setEdgePosition(item.getEdgePosition());
        response.setAnchorKey(item.getAnchorKey());
        response.setOffsetX(item.getOffsetX());
        response.setOffsetY(item.getOffsetY());
        response.setLabel(item.getLabel());
        response.setNotes(item.getNotes());
        response.setColorHex(item.getColorHex());
        response.setDisplayOrder(item.getDisplayOrder());
        if (item.getCharacter() != null) {
            response.setCharacterId(item.getCharacter().getId());
            response.setCharacterName(item.getCharacter().getName());
        }
        if (item.getUser() != null) {
            response.setUserId(item.getUser().getId());
            response.setUserDisplayName(item.getUser().getName());
        }
        return response;
    }
}

