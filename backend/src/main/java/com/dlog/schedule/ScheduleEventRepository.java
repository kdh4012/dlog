package com.dlog.schedule;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ScheduleEventRepository extends JpaRepository<ScheduleEvent, Long> {

    /** 기간 안의 일정 (정렬은 서비스에서: 날짜 → 종일 → 이른 시각) */
    List<ScheduleEvent> findAllByDateBetween(LocalDate from, LocalDate to);
}
