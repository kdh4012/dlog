package com.dlog.schedule;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface ScheduleEventRepository extends JpaRepository<ScheduleEvent, Long> {

    /** from~to 와 겹치는 일정 (기간 일정은 일부만 걸쳐도 포함). 정렬은 서비스에서 */
    @Query("""
            select e from ScheduleEvent e
            where e.date <= :to and coalesce(e.endDate, e.date) >= :from""")
    List<ScheduleEvent> findOverlapping(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
