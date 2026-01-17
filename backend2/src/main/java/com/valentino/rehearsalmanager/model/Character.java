package com.valentino.rehearsalmanager.model;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;

@Entity
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"}) // Ignore Hibernate proxy fields
public class Character {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String description;

    @ManyToOne
    @JoinColumn(name = "play_id")
    @JsonIgnoreProperties({"characters", "rehearsals", "hibernateLazyInitializer", "handler"}) // Allow deserialization but ignore circular references
    private Play play;

    @OneToMany(mappedBy = "character", cascade = CascadeType.REMOVE, orphanRemoval = true)
    @JsonIgnoreProperties("character")
    private List<Assignment> assignments;


    public Character() {}

    public Character(String name, String description, Play play) {
        this.name = name;
        this.description = description;
        this.play = play;
    }

    // Getters and setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public Play getPlay() { return play; }
    public void setPlay(Play play) { this.play = play; }

    public List<Assignment> getAssignments() { return assignments; }
    public void setAssignments(List<Assignment> assignments) { this.assignments = assignments; }
}
