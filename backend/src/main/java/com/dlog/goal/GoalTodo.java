package com.dlog.goal;

import com.dlog.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 목표 아래의 세부 할 일 하나 */
@Getter
@Entity
@Table(name = "goal_todo")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class GoalTodo extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "goal_id", nullable = false)
    private Goal goal;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false)
    private boolean done;

    /** 목표 안에서의 표시 순서 (작을수록 위) */
    @Column(nullable = false)
    private int sortOrder;

    GoalTodo(Goal goal, String title, int sortOrder) {
        this.goal = goal;
        this.title = title;
        this.sortOrder = sortOrder;
    }

    public void changeTitle(String title) {
        this.title = title;
    }

    void changeOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public void changeDone(boolean done) {
        this.done = done;
    }
}
