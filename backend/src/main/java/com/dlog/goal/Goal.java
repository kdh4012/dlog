package com.dlog.goal;

import com.dlog.global.entity.BaseTimeEntity;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

/** 한 해의 목표 하나 */
@Getter
@Entity
@Table(name = "goal")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Goal extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 목표 연도 (예: 2026). 등록 후 바꾸지 않는다 */
    @Column(name = "goal_year", nullable = false)
    private int year;

    /** 목표 월 (1~12). null 이면 연간 목표. 등록 후 바꾸지 않는다 */
    @Column(name = "goal_month")
    private Integer month;

    @Column(nullable = false, length = 200)
    private String title;

    /** 달성했는지 */
    @Column(nullable = false)
    private boolean done;

    /** 같은 해 안에서의 표시 순서 (작을수록 위) */
    @Column(nullable = false)
    private int sortOrder;

    /** 세부 할 일. 목표를 지우면 함께 지워진다 */
    @OneToMany(mappedBy = "goal", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC, id ASC")
    private List<GoalTodo> todos = new ArrayList<>();

    public Goal(int year, Integer month, String title, int sortOrder) {
        this.year = year;
        this.month = month;
        this.title = title;
        this.sortOrder = sortOrder;
    }

    public void changeTitle(String title) {
        this.title = title;
    }

    public void changeDone(boolean done) {
        this.done = done;
    }

    public void changeOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    /** 할 일을 맨 아래에 붙인다 */
    public GoalTodo addTodo(String title) {
        int next = todos.stream().mapToInt(GoalTodo::getSortOrder).max().orElse(0) + 1;
        GoalTodo todo = new GoalTodo(this, title, next);
        todos.add(todo);
        return todo;
    }

    public void removeTodo(GoalTodo todo) {
        todos.remove(todo);
    }
}
