package com.dlog.study.dto;

import com.dlog.study.InterviewStage;
import com.dlog.study.StudyCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

/** registeredAt 이 없으면 저장 시각으로 등록한다. stage 는 면접 질문에만 쓰고 없으면 기술면접 */
public record StudyCardRequest(
        @NotNull StudyCategory category,
        InterviewStage stage,
        @NotBlank @Size(max = 500) String title,
        @NotBlank String content,
        LocalDateTime registeredAt
) {
}
