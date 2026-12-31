package com.dlog.schedule;

import com.dlog.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalTime;

/** 일정 하나 (관리자 전용). endDate 가 있으면 date~endDate 기간 일정 */
@Getter
@Entity
@Table(name = "schedule_event")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ScheduleEvent extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "event_date", nullable = false)
    private LocalDate date;

    /** 마지막 날 (여러 날 일정). null 이면 date 하루 */
    @Column(name = "end_date")
    private LocalDate endDate;

    /** 시각. null 이면 하루 종일 */
    @Column(name = "event_time")
    private LocalTime time;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 1000)
    private String memo;

    public ScheduleEvent(LocalDate date, LocalDate endDate, LocalTime time, String title, String memo) {
        update(date, endDate, time, title, memo);
    }

    /** 마지막 날이 시작일과 같거나 앞서면 하루 일정으로 본다 */
    public void update(LocalDate date, LocalDate endDate, LocalTime time, String title, String memo) {
        this.date = date;
        this.endDate = endDate == null || !endDate.isAfter(date) ? null : endDate;
        this.time = time;
        this.title = title.strip();
        this.memo = memo == null ? "" : memo.strip();
    }
}
