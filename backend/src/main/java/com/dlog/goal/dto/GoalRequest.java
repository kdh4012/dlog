package com.dlog.goal.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** year·month 는 등록 시에만 사용 (수정 시 무시). year 생략 시 올해, month 생략 시 연간 목표 */
public record GoalRequest(
        @Min(2000) @Max(2100) Integer year,
        @Min(1) @Max(12) Integer month,
        @NotBlank @Size(max = 200) String title
) {
}
