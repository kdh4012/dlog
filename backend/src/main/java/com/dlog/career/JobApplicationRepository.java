package com.dlog.career;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface JobApplicationRepository extends JpaRepository<JobApplication, Long> {

    /** 지원일 최신순 */
    List<JobApplication> findAllByOrderByAppliedOnDescIdDesc();
}
