package com.valentino.rehearsalmanager.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "stage_layouts",
    uniqueConstraints = @UniqueConstraint(columnNames = {"production_id", "scene_key"})
)
public class StageLayout {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "production_id", nullable = false)
    @JsonIgnoreProperties({"participations", "createdBy", "selectedScript"})
    private Production production;

    @ManyToOne(optional = false)
    @JoinColumn(name = "play_id", nullable = false)
    @JsonIgnoreProperties({"characters", "rehearsals", "sessions", "scripts"})
    private Play play;

    @ManyToOne
    @JoinColumn(name = "script_id")
    @JsonIgnoreProperties({"lines", "play"})
    private Script script;

    @Column(name = "scene_key", nullable = false)
    private String sceneKey;

    private String sceneLabel;

    private Integer sceneOrder;

    @Column(name = "include_thrust")
    private boolean includeThrust = false;

    @Column(name = "include_wings")
    private boolean includeWings = false;

    @Enumerated(EnumType.STRING)
    @Column(name = "preset_type", nullable = false)
    private StagePreset preset = StagePreset.NINE_ZONE;

    @OneToMany(mappedBy = "layout", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC")
    @JsonIgnore
    private List<StagePosition> positions = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Production getProduction() {
        return production;
    }

    public void setProduction(Production production) {
        this.production = production;
    }

    public Play getPlay() {
        return play;
    }

    public void setPlay(Play play) {
        this.play = play;
    }

    public Script getScript() {
        return script;
    }

    public void setScript(Script script) {
        this.script = script;
    }

    public String getSceneKey() {
        return sceneKey;
    }

    public void setSceneKey(String sceneKey) {
        this.sceneKey = sceneKey;
    }

    public String getSceneLabel() {
        return sceneLabel;
    }

    public void setSceneLabel(String sceneLabel) {
        this.sceneLabel = sceneLabel;
    }

    public Integer getSceneOrder() {
        return sceneOrder;
    }

    public void setSceneOrder(Integer sceneOrder) {
        this.sceneOrder = sceneOrder;
    }

    public boolean isIncludeThrust() {
        return includeThrust;
    }

    public void setIncludeThrust(boolean includeThrust) {
        this.includeThrust = includeThrust;
    }

    public boolean isIncludeWings() {
        return includeWings;
    }

    public void setIncludeWings(boolean includeWings) {
        this.includeWings = includeWings;
    }

    public StagePreset getPreset() {
        return preset;
    }

    public void setPreset(StagePreset preset) {
        this.preset = preset;
    }

    public List<StagePosition> getPositions() {
        return positions;
    }

    public void setPositions(List<StagePosition> positions) {
        this.positions = positions;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}





