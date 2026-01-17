package com.valentino.rehearsalmanager.model;

import java.time.LocalDateTime;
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
@Table(name = "production")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"}) // Ignore Hibernate proxy fields
public class Production {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false, length = 10, updatable = false)
    private String code; // 6-character alphanumeric code

    @Column(length = 255)
    private String name; // User-friendly production name (defaults to play title)

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by_id", nullable = false)
    @JsonIgnoreProperties({"roles", "passwordHash"})
    private User createdBy; // Director/Admin who created the production

    @OneToMany(mappedBy = "production", cascade = CascadeType.REMOVE, orphanRemoval = true)
    @JsonIgnoreProperties({"production", "characters", "rehearsals", "scripts"})
    private List<Play> plays;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private boolean isActive = true;

    private Integer maxParticipants; // Optional limit

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "selected_script_id", nullable = true)
    @JsonIgnoreProperties({"play", "lines", "uploadedBy"})
    private Script selectedScript; // Currently selected script for this production

    @OneToMany(mappedBy = "production", cascade = CascadeType.REMOVE, orphanRemoval = true)
    @JsonIgnoreProperties("production")
    private List<ProductionParticipation> participations;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Production() {}

    public Production(String code, User createdBy) {
        this.code = code;
        this.createdBy = createdBy;
    }

    // Getters and setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public User getCreatedBy() { return createdBy; }
    public void setCreatedBy(User createdBy) { this.createdBy = createdBy; }

    public List<Play> getPlays() { return plays; }
    public void setPlays(List<Play> plays) { this.plays = plays; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public boolean isActive() { return isActive; }
    public void setActive(boolean active) { isActive = active; }

    public Integer getMaxParticipants() { return maxParticipants; }
    public void setMaxParticipants(Integer maxParticipants) { this.maxParticipants = maxParticipants; }

    public List<ProductionParticipation> getParticipations() { return participations; }
    public void setParticipations(List<ProductionParticipation> participations) { this.participations = participations; }

    public Script getSelectedScript() { return selectedScript; }
    public void setSelectedScript(Script selectedScript) { this.selectedScript = selectedScript; }
}
