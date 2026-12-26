package com.dlog.career;

public record ResumeItemResponse(Long id, String section, String label, String value, int sortOrder) {
    static ResumeItemResponse from(ResumeItem r) {
        return new ResumeItemResponse(r.getId(), r.getSection(), r.getLabel(), r.getValue(), r.getSortOrder());
    }
}
