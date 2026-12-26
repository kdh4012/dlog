package com.dlog.career;

import java.time.LocalDate;

public record JobApplicationResponse(
        Long id,
        String company,
        String domain,
        LocalDate appliedOn,
        ApplicationResult result,
        String memo
) {
    static JobApplicationResponse from(JobApplication a) {
        return new JobApplicationResponse(a.getId(), a.getCompany(), a.getDomain(), a.getAppliedOn(), a.getResult(), a.getMemo());
    }
}
