package com.dlog.schedule;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ScheduleEventRepository extends JpaRepository<ScheduleEvent, Long> {

    /** 날짜순, 같은 날은 하루 종일 → 이른 시각 순 */
    List<ScheduleEvent> findAllByDateBetweenOrderByDateAscTimeAscIdAsc(LocalDate from, LocalDate to);
}
