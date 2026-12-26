package com.dlog.career;

/** 지원 결과: 진행 중이거나, 어느 단계에서 끝났는지 (선언 순서 = 화면 선택지 순서) */
public enum ApplicationResult {
    /** 진행 중 */
    IN_PROGRESS,
    /** 서류 탈락 */
    FAILED_DOCUMENT,
    /** 코딩테스트·과제 탈락 */
    FAILED_TEST,
    /** 1차(실무) 면접 탈락 */
    FAILED_FIRST_INTERVIEW,
    /** 최종 면접 탈락 */
    FAILED_FINAL_INTERVIEW,
    /** 최종 합격 */
    PASSED,
    /** 지원 취소·불참 */
    WITHDRAWN
}
