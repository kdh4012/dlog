package com.dlog.study.dto;

import com.dlog.study.InterviewStage;
import com.dlog.study.StudyCard;
import com.dlog.study.StudyCategory;

import java.time.LocalDateTime;

public record StudyCardResponse(
        Long id,
        StudyCategory category,
        /* 면접 질문의 구분. 정리 카드는 null */ InterviewStage stage,
        String title,
        String content,
        LocalDateTime registeredAt
) {
    public static StudyCardResponse from(StudyCard c) {
        return new StudyCardResponse(c.getId(), c.getCategory(), c.getStage(), c.getTitle(), c.getContent(), c.getRegisteredAt());
    }
}
