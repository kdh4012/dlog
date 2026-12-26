package com.dlog.career;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** result 가 없으면 진행 중으로 저장한다 */
public record JobApplicationRequest(
        @NotBlank @Size(max = 100) String company,
        /* 도메인 */ @NotBlank @Size(max = 100) String domain,
        @NotNull LocalDate appliedOn,
        /* 공고 마감일 (선택) */ LocalDate deadline,
        ApplicationResult result,
        @Size(max = 2000) String memo
) {
}
