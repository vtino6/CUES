package com.valentino.rehearsalmanager.model;

import java.time.LocalDateTime;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;

@Entity
@Table(name = "scripts")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Script {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "play_id", nullable = false)
    @JsonIgnoreProperties({"characters", "rehearsals", "sessions"})
    private Play play;

    private String fileName;
    private String filePath; // Path to stored file
    private Long fileSize; // File size in bytes

    @ManyToOne
    @JoinColumn(name = "uploaded_by")
    @JsonIgnoreProperties({"roles", "passwordHash"})
    private User uploadedBy;

    @Column(nullable = false, updatable = false)
    private LocalDateTime uploadedAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    private Boolean isParsed = false; // Whether script has been parsed into lines

    @OneToMany(mappedBy = "script", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnoreProperties({"script"})
    @OrderBy("sequenceOrder ASC")
    private List<ScriptLine> lines;

    @PrePersist
    protected void onCreate() {
        uploadedAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Script() {}

    public Script(Play play, String fileName, String filePath, Long fileSize, User uploadedBy) {
        this.play = play;
        this.fileName = fileName;
        this.filePath = filePath;
        this.fileSize = fileSize;
        this.uploadedBy = uploadedBy;
    }

    // Getters and setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Play getPlay() { return play; }
    public void setPlay(Play play) { this.play = play; }

    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }

    public String getFilePath() { return filePath; }
    public void setFilePath(String filePath) { this.filePath = filePath; }

    public Long getFileSize() { return fileSize; }
    public void setFileSize(Long fileSize) { this.fileSize = fileSize; }

    public User getUploadedBy() { return uploadedBy; }
    public void setUploadedBy(User uploadedBy) { this.uploadedBy = uploadedBy; }

    public LocalDateTime getUploadedAt() { return uploadedAt; }
    public void setUploadedAt(LocalDateTime uploadedAt) { this.uploadedAt = uploadedAt; }

    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }

    public Boolean getIsParsed() { return isParsed; }
    public void setIsParsed(Boolean isParsed) { this.isParsed = isParsed; }

    public List<ScriptLine> getLines() { return lines; }
    public void setLines(List<ScriptLine> lines) { this.lines = lines; }
}

