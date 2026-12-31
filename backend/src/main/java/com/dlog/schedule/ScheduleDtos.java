package com.dlog.schedule;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

/** 일정 API 요청·응답 */
public final class ScheduleDtos {

    private ScheduleDtos() {
    }

    /** time 이 없으면 하루 종일, endDate 가 있으면 date~endDate 기간 일정 */
    public record EventRequest(
            @NotNull LocalDate date,
            LocalDate endDate,
            LocalTime time,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 1000) String memo
    ) {
    }

    /** @param endDate 기간 일정의 마지막 날. 하루 일정이면 null */
    public record EventResponse(Long id, LocalDate date, LocalDate endDate, LocalTime time, String title, String memo) {
        static EventResponse from(ScheduleEvent e) {
            return new EventResponse(e.getId(), e.getDate(), e.getEndDate(), e.getTime(), e.getTitle(), e.getMemo());
        }
    }

    /** 이직 > 지원 현황의 마감일 (진행 중·합격만) */
    public record Deadline(Long applicationId, LocalDate date, String company) {
    }

    /** 일기를 쓴 날 */
    public record DiaryDay(Long diaryId, LocalDate date) {
    }

    /** 공휴일 (대체공휴일 포함) */
    public record Holiday(LocalDate date, String name) {
    }

    /** 기간 안의 일정 + 자동으로 함께 보여줄 날짜들 */
    public record CalendarResponse(List<EventResponse> events, List<Deadline> deadlines, List<DiaryDay> diaries,
                                   List<Holiday> holidays) {
    }
}
