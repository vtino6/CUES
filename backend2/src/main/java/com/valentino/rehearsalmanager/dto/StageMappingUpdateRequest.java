package com.valentino.rehearsalmanager.dto;

import java.util.List;

public class StageMappingUpdateRequest {
    private List<StageMappingItemRequest> items;

    public List<StageMappingItemRequest> getItems() {
        return items;
    }

    public void setItems(List<StageMappingItemRequest> items) {
        this.items = items;
    }
}

