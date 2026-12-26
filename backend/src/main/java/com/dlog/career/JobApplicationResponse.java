package com.dlog.career;

import java.time.LocalDate;

public record JobApplicationResponse(
        Long id,
        String company,
        String position,
        LocalDate appliedOn,
        ApplicationResult result,
        String memo
) {
    static JobApplicationResponse from(JobApplication a) {
        return new JobApplicationResponse(a.getId(), a.getCompany(), a.getPosition(), a.getAppliedOn(), a.getResult(), a.getMemo());
    }
}
