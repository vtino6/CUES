package com.valentino.rehearsalmanager.model;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

@Entity
public class Assignment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDate assignedDate;

    @ManyToOne(optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnoreProperties({"assignments", "participations", "roles", "passwordHash"})
    private User user;

    @ManyToOne(optional = false)
    @JoinColumn(name = "character_id", nullable = false)
    @JsonIgnoreProperties({"assignments"}) // Allow play to be serialized, but ignore assignments to avoid circular reference
    private Character character;

    public Assignment() {}

    public Assignment(LocalDate assignedDate, User user, Character character) {
        this.assignedDate = assignedDate;
        this.user = user;
        this.character = character;
    }

    // Getters and setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public LocalDate getAssignedDate() { return assignedDate; }
    public void setAssignedDate(LocalDate assignedDate) { this.assignedDate = assignedDate; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public Character getCharacter() { return character; }
    public void setCharacter(Character character) { this.character = character; }
}
