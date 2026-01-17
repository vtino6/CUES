package com.valentino.rehearsalmanager.model;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "character_scenes",
    uniqueConstraints = @UniqueConstraint(columnNames = {"character_id", "play_id", "scene_key"})
)
public class CharacterScene {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "character_id", nullable = false)
    @JsonIgnoreProperties({"assignments", "play", "scenes"})
    private Character character;

    @ManyToOne(optional = false)
    @JoinColumn(name = "play_id", nullable = false)
    @JsonIgnoreProperties({"characters", "rehearsals", "sessions", "scripts"})
    private Play play;

    @Column(name = "scene_key", nullable = false, length = 255)
    private String sceneKey;

    @Column(name = "scene_label", length = 255)
    private String sceneLabel;

    @Column(name = "is_manual", nullable = false)
    private boolean isManual = false; // true if manually assigned, false if from script

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    public CharacterScene() {}

    public CharacterScene(Character character, Play play, String sceneKey, String sceneLabel, boolean isManual) {
        this.character = character;
        this.play = play;
        this.sceneKey = sceneKey;
        this.sceneLabel = sceneLabel;
        this.isManual = isManual;
    }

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

    // Getters and setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Character getCharacter() {
        return character;
    }

    public void setCharacter(Character character) {
        this.character = character;
    }

    public Play getPlay() {
        return play;
    }

    public void setPlay(Play play) {
        this.play = play;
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

    public boolean isManual() {
        return isManual;
    }

    public void setManual(boolean isManual) {
        this.isManual = isManual;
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





