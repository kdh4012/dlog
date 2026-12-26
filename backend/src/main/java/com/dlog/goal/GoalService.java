package com.dlog.goal;

import com.dlog.global.error.BusinessException;
import com.dlog.global.error.ErrorCode;
import com.dlog.goal.dto.GoalRequest;
import com.dlog.goal.dto.GoalResponse;
import com.dlog.goal.dto.GoalTodoRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class GoalService {

    private static final ZoneId KST = ZoneId.of("Asia/Seoul");

    private final GoalRepository repository;
    private final GoalTodoRepository todoRepository;

    /** 올해 (한국 시간) */
    public static int thisYear() {
        return Year.now(KST).getValue();
    }

    /** month 가 null 이면 연간 목표, 있으면 그 달의 목표 */
    public List<GoalResponse> getAll(int year, Integer month) {
        return find(year, month).stream().map(GoalResponse::from).toList();
    }

    private List<Goal> find(int year, Integer month) {
        return month == null
                ? repository.findAllByYearAndMonthIsNullOrderBySortOrderAscIdAsc(year)
                : repository.findAllByYearAndMonthOrderBySortOrderAscIdAsc(year, month);
    }

    @Transactional
    public GoalResponse create(GoalRequest r) {
        int year = r.year() != null ? r.year() : thisYear();
        Integer month = r.month();
        int order = (month == null ? repository.findMaxYearlySortOrder(year) : repository.findMaxMonthlySortOrder(year, month)) + 1;
        return GoalResponse.from(repository.save(new Goal(year, month, r.title().trim(), order)));
    }

    @Transactional
    public GoalResponse update(Long id, GoalRequest r) {
        Goal goal = findById(id);
        goal.changeTitle(r.title().trim());
        return GoalResponse.from(goal);
    }

    @Transactional
    public GoalResponse changeDone(Long id, boolean done) {
        Goal goal = findById(id);
        goal.changeDone(done);
        return GoalResponse.from(goal);
    }

    /**
     * 순서 변경. ids 는 그 해 목표 id 전체를 원하는 순서대로 담아야 한다
     * (화면이 오래돼 목록이 달라졌으면 400 → 화면에서 다시 불러온다).
     */
    @Transactional
    public List<GoalResponse> reorder(int year, Integer month, List<Long> ids) {
        List<Goal> goals = find(year, month);
        Map<Long, Goal> byId = goals.stream().collect(Collectors.toMap(Goal::getId, g -> g));
        if (ids.size() != goals.size() || !byId.keySet().equals(new HashSet<>(ids))) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        for (int i = 0; i < ids.size(); i++) {
            byId.get(ids.get(i)).changeOrder(i + 1);
        }
        return getAll(year, month);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    // ---------- 세부 할 일: 바뀐 목표 하나를 통째로 돌려준다 ----------

    @Transactional
    public GoalResponse addTodo(Long goalId, GoalTodoRequest r) {
        Goal goal = findById(goalId);
        goal.addTodo(r.title().trim());
        repository.flush(); // 새 할 일의 id 를 응답에 담기 위해
        return GoalResponse.from(goal);
    }

    @Transactional
    public GoalResponse updateTodo(Long todoId, GoalTodoRequest r) {
        GoalTodo todo = findTodo(todoId);
        todo.changeTitle(r.title().trim());
        return GoalResponse.from(todo.getGoal());
    }

    @Transactional
    public GoalResponse changeTodoDone(Long todoId, boolean done) {
        GoalTodo todo = findTodo(todoId);
        todo.changeDone(done);
        return GoalResponse.from(todo.getGoal());
    }

    @Transactional
    public GoalResponse reorderTodos(Long goalId, List<Long> ids) {
        Goal goal = findById(goalId);
        if (!goal.reorderTodos(ids)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        return GoalResponse.from(goal);
    }

    @Transactional
    public void deleteTodo(Long todoId) {
        GoalTodo todo = findTodo(todoId);
        todo.getGoal().removeTodo(todo);
    }

    private GoalTodo findTodo(Long id) {
        return todoRepository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.GOAL_NOT_FOUND));
    }

    private Goal findById(Long id) {
        return repository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.GOAL_NOT_FOUND));
    }
}
