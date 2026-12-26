package com.dlog.goal;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface GoalRepository extends JpaRepository<Goal, Long> {

    /** 연간 목표: 정한 순서대로 (같으면 먼저 등록한 순) */
    List<Goal> findAllByYearAndMonthIsNullOrderBySortOrderAscIdAsc(int year);

    /** 그 달의 목표: 정한 순서대로 */
    List<Goal> findAllByYearAndMonthOrderBySortOrderAscIdAsc(int year, int month);

    /** 새 목표는 같은 묶음(연간 또는 그 달)의 맨 아래에 붙인다 */
    @Query("select coalesce(max(g.sortOrder), 0) from Goal g where g.year = :year and g.month is null")
    int findMaxYearlySortOrder(@Param("year") int year);

    @Query("select coalesce(max(g.sortOrder), 0) from Goal g where g.year = :year and g.month = :month")
    int findMaxMonthlySortOrder(@Param("year") int year, @Param("month") int month);
}
