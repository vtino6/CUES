package com.valentino.rehearsalmanager.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "stage_mapping_items")
public class StageMappingItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "mapping_id")
    private StageMapping mapping;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private StageMappingItemType type = StageMappingItemType.NOTE;

    @Enumerated(EnumType.STRING)
    @Column(name = "zone", length = 32)
    private StageZone zone;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_zone", length = 32)
    private StageZone targetZone;

    @Enumerated(EnumType.STRING)
    @Column(name = "edge_position", length = 16)
    private StageZoneEdge edgePosition;

    @Column(name = "anchor_key", length = 64)
    private String anchorKey;

    private Double offsetX;
    private Double offsetY;

    @Column(length = 120)
    private String label;

    @Column(length = 512)
    private String notes;

    @Column(length = 16)
    private String colorHex;

    @Column(name = "display_order")
    private Integer displayOrder = 0;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "character_id")
    private Character character;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    public Long getId() {
        return id;
    }

    public StageMapping getMapping() {
        return mapping;
    }

    public void setMapping(StageMapping mapping) {
        this.mapping = mapping;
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

    public Character getCharacter() {
        return character;
    }

    public void setCharacter(Character character) {
        this.character = character;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }
}

