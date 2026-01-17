package com.valentino.rehearsalmanager.dto;

import com.valentino.rehearsalmanager.model.StageMappingItemType;
import com.valentino.rehearsalmanager.model.StageZone;
import com.valentino.rehearsalmanager.model.StageZoneEdge;

public class StageMappingItemResponse {
    private Long id;
    private StageMappingItemType type;
    private StageZone zone;
    private StageZone targetZone;
    private StageZoneEdge edgePosition;
    private String anchorKey;
    private Double offsetX;
    private Double offsetY;
    private String label;
    private String notes;
    private String colorHex;
    private Integer displayOrder;
    private Long characterId;
    private String characterName;
    private Long userId;
    private String userDisplayName;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public StageMappingItemType getType() {
        return type;
    }

    public void setType(StageMappingItemType type) {
        this.type = type;
    }

    public StageZone getZone() {
        return zone;
    }

    public void setZone(StageZone zone) {
        this.zone = zone;
    }

    public StageZone getTargetZone() {
        return targetZone;
    }

    public void setTargetZone(StageZone targetZone) {
        this.targetZone = targetZone;
    }

    public StageZoneEdge getEdgePosition() {
        return edgePosition;
    }

    public void setEdgePosition(StageZoneEdge edgePosition) {
        this.edgePosition = edgePosition;
    }

    public String getAnchorKey() {
        return anchorKey;
    }

    public void setAnchorKey(String anchorKey) {
        this.anchorKey = anchorKey;
    }

    public Double getOffsetX() {
        return offsetX;
    }

    public void setOffsetX(Double offsetX) {
        this.offsetX = offsetX;
    }

    public Double getOffsetY() {
        return offsetY;
    }

    public void setOffsetY(Double offsetY) {
        this.offsetY = offsetY;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public String getColorHex() {
        return colorHex;
    }

    public void setColorHex(String colorHex) {
        this.colorHex = colorHex;
    }

    public Integer getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(Integer displayOrder) {
        this.displayOrder = displayOrder;
    }

    public Long getCharacterId() {
        return characterId;
    }

    public void setCharacterId(Long characterId) {
        this.characterId = characterId;
    }

    public String getCharacterName() {
        return characterName;
    }

    public void setCharacterName(String characterName) {
        this.characterName = characterName;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getUserDisplayName() {
        return userDisplayName;
    }

    public void setUserDisplayName(String userDisplayName) {
        this.userDisplayName = userDisplayName;
    }
}

