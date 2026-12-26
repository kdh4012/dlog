package com.dlog.goal.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** 세부 할 일 추가·수정 */
public record GoalTodoRequest(@NotBlank @Size(max = 200) String title) {
}
