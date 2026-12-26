package com.dlog.goal.dto;

import com.dlog.goal.Goal;
import com.dlog.goal.GoalTodo;

import java.util.List;

/**
 * @param month 목표 월. 연간 목표면 null
 * @param todos 세부 할 일 (정한 순서대로)
 */
public record GoalResponse(Long id, int year, Integer month, String title, boolean done, List<Todo> todos) {

    public record Todo(Long id, String title, boolean done) {
        static Todo from(GoalTodo t) {
            return new Todo(t.getId(), t.getTitle(), t.isDone());
        }
    }

    public static GoalResponse from(Goal g) {
        return new GoalResponse(g.getId(), g.getYear(), g.getMonth(), g.getTitle(), g.isDone(), g.getTodos().stream().map(Todo::from).toList());
    }
}
