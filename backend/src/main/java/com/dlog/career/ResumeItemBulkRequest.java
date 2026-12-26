package com.dlog.career;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** 한 번에 붙여 넣은 항목들 (입력 순서대로 저장) */
public record ResumeItemBulkRequest(@NotNull @Size(max = 300) List<@Valid ResumeItemRequest> items) {
}
