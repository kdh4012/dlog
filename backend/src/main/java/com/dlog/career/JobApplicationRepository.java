package com.dlog.career;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {

    /** 지원일 최신순 */
    List<JobApplication> findAllByOrderByAppliedOnDescIdDesc();

    /** 달력: 기간 안에 마감일이 있는 기록 */
    List<JobApplication> findAllByDeadlineBetween(LocalDate from, LocalDate to);
}
