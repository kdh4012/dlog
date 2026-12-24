package com.dlog.study;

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

import java.time.LocalDateTime;

/** 학습 노트 카드: 정리 또는 면접 질문 (관리자 전용) */
@Getter
@Entity
@Table(name = "study_card")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudyCard extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private StudyCategory category;

    @Column(nullable = false, length = 500)
    private String title;

    /** 마크다운 본문 */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    /** 등록일자. 기본은 작성 시각이고 직접 고칠 수 있다. 목록은 이 값의 최신순 */
    @Column(nullable = false)
    private LocalDateTime registeredAt;

    @Builder
    private StudyCard(StudyCategory category, String title, String content, LocalDateTime registeredAt) {
        update(category, title, content, registeredAt);
    }

    public void update(StudyCategory category, String title, String content, LocalDateTime registeredAt) {
        this.category = category;
        this.title = title;
        this.content = content;
        this.registeredAt = registeredAt == null ? LocalDateTime.now() : registeredAt;
    }
}
