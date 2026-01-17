package com.valentino.rehearsalmanager.dto;

import com.valentino.rehearsalmanager.model.StagePreset;

public class StageLayoutUpdateRequest {

    private Boolean includeThrust;
    private Boolean includeWings;
    private StagePreset preset;

    public Boolean getIncludeThrust() {
        return includeThrust;
    }

    public void setIncludeThrust(Boolean includeThrust) {
        this.includeThrust = includeThrust;
    }

    public Boolean getIncludeWings() {
        return includeWings;
    }

    public void setIncludeWings(Boolean includeWings) {
        this.includeWings = includeWings;
    }

    public StagePreset getPreset() {
        return preset;
    }

    public void setPreset(StagePreset preset) {
        this.preset = preset;
    }
}





