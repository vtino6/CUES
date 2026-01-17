package com.valentino.rehearsalmanager.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;

@Entity
public class RehearsalParticipation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private boolean attended;
    private String comments;

    @ManyToOne
    @JoinColumn(name = "user_id")
    @JsonIgnoreProperties({"participations", "roles", "passwordHash"})
    private User user;

    @ManyToOne
    @JoinColumn(name = "rehearsal_id")
    @JsonIgnoreProperties({"participations"})
    private Rehearsal rehearsal;

    public RehearsalParticipation() {}

    public RehearsalParticipation(boolean attended, String comments, User user, Rehearsal rehearsal) {
        this.attended = attended;
        this.comments = comments;
        this.user = user;
        this.rehearsal = rehearsal;
    }

    // Getters and setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public boolean isAttended() { return attended; }
    public void setAttended(boolean attended) { this.attended = attended; }

    public String getComments() { return comments; }
    public void setComments(String comments) { this.comments = comments; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public Rehearsal getRehearsal() { return rehearsal; }
    public void setRehearsal(Rehearsal rehearsal) { this.rehearsal = rehearsal; }
}
