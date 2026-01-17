package com.valentino.rehearsalmanager.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;

@Entity
@Table(name = "script_lines")
public class ScriptLine {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "script_id", nullable = false)
    @JsonIgnoreProperties({"lines"})
    private Script script;

    @ManyToOne
    @JoinColumn(name = "character_id")
    @JsonIgnoreProperties({"assignments", "play"})
    private Character character; // null for stage directions

    @Column(nullable = false, length = 2000)
    private String lineText;

    @Column(nullable = false)
    private Integer sequenceOrder; // Order in the script

    private String scene; // e.g., "Act 1, Scene 2"
    private String act;
    private String sceneNumber;

    private String scriptCharacterName; // Character name as it appears in the script file

    public ScriptLine() {}

    public ScriptLine(Script script, String lineText, Integer sequenceOrder, Character character) {
        this.script = script;
        this.lineText = lineText;
        this.sequenceOrder = sequenceOrder;
        this.character = character;
    }

    // Getters and setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Script getScript() { return script; }
    public void setScript(Script script) { this.script = script; }

    public Character getCharacter() { return character; }
    public void setCharacter(Character character) { this.character = character; }

    public String getLineText() { return lineText; }
    public void setLineText(String lineText) { this.lineText = lineText; }

    public Integer getSequenceOrder() { return sequenceOrder; }
    public void setSequenceOrder(Integer sequenceOrder) { this.sequenceOrder = sequenceOrder; }

    public String getScene() { return scene; }
    public void setScene(String scene) { this.scene = scene; }

    public String getAct() { return act; }
    public void setAct(String act) { this.act = act; }

    public String getSceneNumber() { return sceneNumber; }
    public void setSceneNumber(String sceneNumber) { this.sceneNumber = sceneNumber; }

    public String getScriptCharacterName() { return scriptCharacterName; }
    public void setScriptCharacterName(String scriptCharacterName) { this.scriptCharacterName = scriptCharacterName; }
}





