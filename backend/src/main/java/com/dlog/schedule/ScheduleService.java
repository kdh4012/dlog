package com.dlog.schedule;

import com.dlog.career.ApplicationResult;
import com.dlog.career.JobApplicationRepository;
import com.dlog.diary.DiaryRepository;
import com.dlog.global.error.BusinessException;
import com.dlog.global.error.ErrorCode;
import com.dlog.schedule.ScheduleDtos.CalendarResponse;
import com.dlog.schedule.ScheduleDtos.Deadline;
import com.dlog.schedule.ScheduleDtos.DiaryDay;
import com.dlog.schedule.ScheduleDtos.EventRequest;
import com.dlog.schedule.ScheduleDtos.EventResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ScheduleService {

    /** 한 번에 조회할 수 있는 최대 기간 (달력 한 화면 + 여유) */
    private static final int MAX_DAYS = 62;

    private final ScheduleEventRepository repository;
    private final JobApplicationRepository applicationRepository;
    private final DiaryRepository diaryRepository;
    private final HolidayClient holidayClient;

    /** from~to (둘 다 포함) 의 일정, 진행 중인 지원 마감일, 일기 쓴 날, 공휴일 */
    public CalendarResponse getCalendar(LocalDate from, LocalDate to) {
        if (to.isBefore(from) || from.plusDays(MAX_DAYS).isBefore(to)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT);
        }
        // 시각 없는(종일) 일정이 그날 맨 위. DB 마다 NULL 정렬 위치가 달라 정렬은 여기서 한다
        var events = repository.findOverlapping(from, to).stream()
                .sorted(Comparator.comparing(ScheduleEvent::getDate)
                        .thenComparing(ScheduleEvent::getTime, Comparator.nullsFirst(Comparator.naturalOrder()))
                        .thenComparing(ScheduleEvent::getId))
                .map(EventResponse::from).toList();
        var deadlines = applicationRepository.findAllByDeadlineBetween(from, to).stream()
                // 탈락·취소는 끝난 지원이라 달력에 띄우지 않는다
                .filter(a -> a.getResult() == ApplicationResult.IN_PROGRESS || a.getResult() == ApplicationResult.PASSED)
                .sorted(Comparator.comparing(a -> a.getDeadline()))
                .map(a -> new Deadline(a.getId(), a.getDeadline(), a.getCompany()))
                .toList();
        var diaries = diaryRepository.findAllByEntryDateBetween(from, to).stream()
                .map(d -> new DiaryDay(d.getId(), d.getEntryDate()))
                .toList();
        var holidays = holidayClient.between(from, to).stream()
                .map(h -> new ScheduleDtos.Holiday(h.date(), h.name()))
                .toList();
        return new CalendarResponse(events, deadlines, diaries, holidays);
    }

    @Transactional
    public EventResponse create(EventRequest r) {
        return EventResponse.from(repository.save(new ScheduleEvent(r.date(), r.endDate(), r.time(), r.title(), r.memo())));
    }

    @Transactional
    public EventResponse update(Long id, EventRequest r) {
        ScheduleEvent e = findById(id);
        e.update(r.date(), r.endDate(), r.time(), r.title(), r.memo());
        return EventResponse.from(e);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    private ScheduleEvent findById(Long id) {
        return repository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.SCHEDULE_EVENT_NOT_FOUND));
    }
}
