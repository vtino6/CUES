package com.valentino.rehearsalmanager.dto;

import java.util.List;

public class StageMappingResponse {
    private Long mappingId;
    private Long productionId;
    private Long layoutId;
    private String sceneKey;
    private String sceneLabel;
    private List<StageMappingItemResponse> items;

    public Long getMappingId() {
        return mappingId;
    }

    public void setMappingId(Long mappingId) {
        this.mappingId = mappingId;
    }

    public Long getProductionId() {
        return productionId;
    }

    public void setProductionId(Long productionId) {
        this.productionId = productionId;
    }

    public Long getLayoutId() {
        return layoutId;
    }

    public void setLayoutId(Long layoutId) {
        this.layoutId = layoutId;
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

    public List<StageMappingItemResponse> getItems() {
        return items;
    }

    public void setItems(List<StageMappingItemResponse> items) {
        this.items = items;
    }
}

