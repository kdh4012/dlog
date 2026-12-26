package com.dlog.career;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** value 는 사진(data URL)까지 담으므로 넉넉하게 둔다 */
public record ResumeItemRequest(
        @NotBlank @Size(max = 50) String section,
        @NotBlank @Size(max = 100) String label,
        @Size(max = 500_000) String value
) {
}
