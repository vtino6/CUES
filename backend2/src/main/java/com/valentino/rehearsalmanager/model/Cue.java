package com.valentino.rehearsalmanager.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "cues")
public class Cue {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "production_id", nullable = false)
    @JsonIgnoreProperties({"participations", "createdBy", "selectedScript", "hibernateLazyInitializer", "handler"})
    private Production production;

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id", nullable = false)
    @JsonIgnoreProperties({"roles", "passwordHash", "assignments"})
    private User createdBy;

    @ManyToOne(optional = true, fetch = FetchType.LAZY)
    @JoinColumn(name = "target_user_id", nullable = true)
    @JsonIgnoreProperties({"roles", "passwordHash", "assignments"})
    private User targetUser;

    @Column(nullable = false)
    private boolean targetAllActors = false;

    @Column(nullable = false, length = 2000)
    private String message; // The message content

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "cue", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JsonIgnoreProperties("cue")
    private List<CueReadReceipt> readReceipts = new ArrayList<>();

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Cue() {}

    public Cue(Production production, User createdBy, String message) {
        this.production = production;
        this.createdBy = createdBy;
        this.message = message;
    }

    // Getters and setters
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

    public User getCreatedBy() {
        return createdBy;
    }

    public void setCreatedBy(User createdBy) {
        this.createdBy = createdBy;
    }

    public User getTargetUser() {
        return targetUser;
    }

    public void setTargetUser(User targetUser) {
        this.targetUser = targetUser;
    }

    public boolean isTargetAllActors() {
        return targetAllActors;
    }

    public void setTargetAllActors(boolean targetAllActors) {
        this.targetAllActors = targetAllActors;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public List<CueReadReceipt> getReadReceipts() {
        return readReceipts;
    }

    public void setReadReceipts(List<CueReadReceipt> readReceipts) {
        this.readReceipts = readReceipts;
    }
}


