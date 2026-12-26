package com.dlog.goal.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

/** 목표의 할 일 id 전체를 보여줄 순서대로 */
public record GoalTodoOrderRequest(@NotNull List<@NotNull Long> ids) {
}
