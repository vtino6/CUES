package com.valentino.rehearsalmanager.model;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "production_participation")
public class ProductionParticipation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "production_id", nullable = false)
    @JsonIgnoreProperties("participations")
    private Production production;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnoreProperties({"passwordHash"})
    private User user;

    @jakarta.persistence.Column(nullable = false, updatable = false)
    private LocalDateTime joinedAt;

    @jakarta.persistence.Column(nullable = false)
    private ParticipationStatus status = ParticipationStatus.ACCEPTED;

    @ElementCollection
    @CollectionTable(name = "production_participation_roles", 
                     joinColumns = @JoinColumn(name = "participation_id"))
    @Column(name = "role")
    private Set<String> roles = new HashSet<>(); // Production-scoped roles: "DIRECTOR", "ADMIN", "ACTOR"

    @PrePersist
    protected void onCreate() {
        joinedAt = LocalDateTime.now();
    }

    public ProductionParticipation() {}

    public ProductionParticipation(Production production, User user) {
        this.production = production;
        this.user = user;
    }

    // Getters and setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Production getProduction() { return production; }
    public void setProduction(Production production) { this.production = production; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public LocalDateTime getJoinedAt() { return joinedAt; }
    public void setJoinedAt(LocalDateTime joinedAt) { this.joinedAt = joinedAt; }

    public ParticipationStatus getStatus() { return status; }
    public void setStatus(ParticipationStatus status) { this.status = status; }

    public Set<String> getRoles() { return roles; }
    public void setRoles(Set<String> roles) { this.roles = roles != null ? roles : new HashSet<>(); }
    
    public boolean hasRole(String role) {
        return roles.contains(role);
    }
    
    public void addRole(String role) {
        roles.add(role);
    }
    
    public void removeRole(String role) {
        roles.remove(role);
    }
}
