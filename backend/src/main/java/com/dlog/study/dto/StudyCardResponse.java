package com.dlog.study.dto;

import com.dlog.study.StudyCard;
import com.dlog.study.StudyCategory;

import java.time.LocalDateTime;

public record StudyCardResponse(
        Long id,
        StudyCategory category,
        String title,
        String content,
        LocalDateTime registeredAt
) {
    public static StudyCardResponse from(StudyCard c) {
        return new StudyCardResponse(c.getId(), c.getCategory(), c.getTitle(), c.getContent(), c.getRegisteredAt());
    }
}
