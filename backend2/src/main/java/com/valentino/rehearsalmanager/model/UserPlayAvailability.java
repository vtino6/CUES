package com.valentino.rehearsalmanager.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;

@Entity
@Table(name = "user_play_availability")
public class UserPlayAvailability {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnoreProperties({"assignments", "participations", "roles", "passwordHash", "availabilities"})
    private User user;

    @ManyToOne
    @JoinColumn(name = "play_id", nullable = false)
    @JsonIgnoreProperties({"characters", "rehearsals", "availabilities"})
    private Play play;

    @Column(nullable = false)
    private boolean available = true; // Can be used to mark as unavailable later

    // Constructors
    public UserPlayAvailability() {}

    public UserPlayAvailability(User user, Play play) {
        this.user = user;
        this.play = play;
        this.available = true;
    }

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Play getPlay() {
        return play;
    }

    public void setPlay(Play play) {
        this.play = play;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }
}

