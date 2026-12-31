package com.dlog.diary;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface DiaryRepository extends JpaRepository<DiaryEntry, Long> {

    /** 달력: 기간 안에 쓴 일기 */
    List<DiaryEntry> findAllByEntryDateBetween(LocalDate from, LocalDate to);

    /** 최근 날짜 순 (같은 날이면 나중에 쓴 순) */
    Page<DiaryEntry> findAllByOrderByEntryDateDescIdDesc(Pageable pageable);
}
