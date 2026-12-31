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

/** 일정 하나 (관리자 전용) */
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

    /** 시각. null 이면 하루 종일 */
    @Column(name = "event_time")
    private LocalTime time;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(nullable = false, length = 1000)
    private String memo;

    public ScheduleEvent(LocalDate date, LocalTime time, String title, String memo) {
        update(date, time, title, memo);
    }

    public void update(LocalDate date, LocalTime time, String title, String memo) {
        this.date = date;
        this.time = time;
        this.title = title.strip();
        this.memo = memo == null ? "" : memo.strip();
    }
}
