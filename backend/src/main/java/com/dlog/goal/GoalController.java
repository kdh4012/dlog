package com.dlog.goal;

import com.dlog.goal.dto.GoalDoneRequest;
import com.dlog.goal.dto.GoalOrderRequest;
import com.dlog.goal.dto.GoalRequest;
import com.dlog.goal.dto.GoalResponse;
import com.dlog.goal.dto.GoalTodoOrderRequest;
import com.dlog.goal.dto.GoalTodoRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 연도별 목표 API - SecurityConfig 에서 관리자 전용으로 제한 (나만 보기) */
@RestController
@RequestMapping("/api/goals")
@RequiredArgsConstructor
public class GoalController {

    private final GoalService goalService;

    /** year 생략 시 올해. month 가 없으면 연간 목표, 있으면 그 달의 목표 */
    @GetMapping
    public List<GoalResponse> getAll(@RequestParam(required = false) Integer year,
                                     @RequestParam(required = false) @Min(1) @Max(12) Integer month) {
        return goalService.getAll(year != null ? year : GoalService.thisYear(), month);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public GoalResponse create(@Valid @RequestBody GoalRequest request) {
        return goalService.create(request);
    }

    /** 순서 변경: 그 해 목표 id 전체를 순서대로 */
    @PutMapping("/order")
    public List<GoalResponse> reorder(@Valid @RequestBody GoalOrderRequest request) {
        return goalService.reorder(request.year(), request.month(), request.ids());
    }

    @PutMapping("/{id}")
    public GoalResponse update(@PathVariable Long id, @Valid @RequestBody GoalRequest request) {
        return goalService.update(id, request);
    }

    /** 달성 표시만 바꾼다 */
    @PatchMapping("/{id}/done")
    public GoalResponse changeDone(@PathVariable Long id, @Valid @RequestBody GoalDoneRequest request) {
        return goalService.changeDone(id, request.done());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        goalService.delete(id);
    }

    // ---------- 세부 할 일 ----------

    @PostMapping("/{id}/todos")
    @ResponseStatus(HttpStatus.CREATED)
    public GoalResponse addTodo(@PathVariable Long id, @Valid @RequestBody GoalTodoRequest request) {
        return goalService.addTodo(id, request);
    }

    /** 할 일 순서 변경: 그 목표의 할 일 id 전체를 순서대로 */
    @PutMapping("/{id}/todos/order")
    public GoalResponse reorderTodos(@PathVariable Long id, @Valid @RequestBody GoalTodoOrderRequest request) {
        return goalService.reorderTodos(id, request.ids());
    }

    @PutMapping("/todos/{todoId}")
    public GoalResponse updateTodo(@PathVariable Long todoId, @Valid @RequestBody GoalTodoRequest request) {
        return goalService.updateTodo(todoId, request);
    }

    @PatchMapping("/todos/{todoId}/done")
    public GoalResponse changeTodoDone(@PathVariable Long todoId, @Valid @RequestBody GoalDoneRequest request) {
        return goalService.changeTodoDone(todoId, request.done());
    }

    @DeleteMapping("/todos/{todoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTodo(@PathVariable Long todoId) {
        goalService.deleteTodo(todoId);
    }
}
