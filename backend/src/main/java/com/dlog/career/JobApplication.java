package com.dlog.career;

import com.dlog.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/** 지원 기록 한 건 (관리자 전용) */
@Getter
@Entity
@Table(name = "job_application")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class JobApplication extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String company;

    /** 도메인 (예: 반도체 MES, 핀테크) */
    @Column(name = "business_domain", nullable = false, length = 100)
    private String domain;

    @Column(name = "applied_on", nullable = false)
    private LocalDate appliedOn;

    /** 공고 마감일. 모르면 null */
    private LocalDate deadline;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private ApplicationResult result;

    /** 면접 후기·탈락 사유 등 자유 메모 */
    @Column(nullable = false, length = 2000)
    private String memo;

    @Builder
    private JobApplication(String company, String domain, LocalDate appliedOn, LocalDate deadline, ApplicationResult result,
                           String memo) {
        update(company, domain, appliedOn, deadline, result, memo);
    }

    public void update(String company, String domain, LocalDate appliedOn, LocalDate deadline, ApplicationResult result,
                       String memo) {
        this.company = company.strip();
        this.domain = domain.strip();
        this.appliedOn = appliedOn;
        this.deadline = deadline;
        this.result = result == null ? ApplicationResult.IN_PROGRESS : result;
        this.memo = memo == null ? "" : memo.strip();
    }
}
