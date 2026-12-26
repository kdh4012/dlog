package com.dlog.goal.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/** 그 해(month 가 있으면 그 달)의 목표 id 전체를 보여줄 순서대로 */
public record GoalOrderRequest(@NotNull Integer year, @Min(1) @Max(12) Integer month, @NotNull List<@NotNull Long> ids) {
}
