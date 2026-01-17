package com.valentino.rehearsalmanager.dto;

import java.util.List;

import com.valentino.rehearsalmanager.model.StagePreset;

public class StageLayoutResponse {
    private Long layoutId;
    private Long productionId;
    private Long playId;
    private Long scriptId;
    private String sceneKey;
    private String sceneLabel;
    private Integer sceneOrder;
    private boolean includeThrust;
    private boolean includeWings;
    private StagePreset preset;
    private List<StagePositionResponse> positions;

    public Long getLayoutId() {
        return layoutId;
    }

    public void setLayoutId(Long layoutId) {
        this.layoutId = layoutId;
    }

    public Long getProductionId() {
        return productionId;
    }

    public void setProductionId(Long productionId) {
        this.productionId = productionId;
    }

    public Long getPlayId() {
        return playId;
    }

    public void setPlayId(Long playId) {
        this.playId = playId;
    }

    public Long getScriptId() {
        return scriptId;
    }

    public void setScriptId(Long scriptId) {
        this.scriptId = scriptId;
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

    public Integer getSceneOrder() {
        return sceneOrder;
    }

    public void setSceneOrder(Integer sceneOrder) {
        this.sceneOrder = sceneOrder;
    }

    public boolean isIncludeThrust() {
        return includeThrust;
    }

    public void setIncludeThrust(boolean includeThrust) {
        this.includeThrust = includeThrust;
    }

    public boolean isIncludeWings() {
        return includeWings;
    }

    public void setIncludeWings(boolean includeWings) {
        this.includeWings = includeWings;
    }

    public StagePreset getPreset() {
        return preset;
    }

    public void setPreset(StagePreset preset) {
        this.preset = preset;
    }

    public List<StagePositionResponse> getPositions() {
        return positions;
    }

    public void setPositions(List<StagePositionResponse> positions) {
        this.positions = positions;
    }
}





