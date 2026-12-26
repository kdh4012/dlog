package com.dlog.career;

import com.dlog.global.entity.BaseTimeEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 지원서 정보 한 줄: 구분(인적사항·학력 등) + 항목 이름 + 값 (관리자 전용) */
@Getter
@Entity
@Table(name = "resume_item")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ResumeItem extends BaseTimeEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String section;

    @Column(nullable = false, length = 100)
    private String label;

    /** 여러 줄 글이나 사진(data URL)이 들어간다. VALUE 는 SQL 예약어라 item_value 로 둔다 */
    @Column(name = "item_value", nullable = false, columnDefinition = "TEXT")
    private String value;

    /** 화면 표시 순서. 구분 순서도 이 값으로 처음 나온 순서를 따른다 */
    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    @Builder
    private ResumeItem(String section, String label, String value, int sortOrder) {
        update(section, label, value);
        this.sortOrder = sortOrder;
    }

    public void update(String section, String label, String value) {
        this.section = section.strip();
        this.label = label.strip();
        // 여러 줄 값의 앞뒤 빈 줄만 정리하고, 줄 안의 들여쓰기는 그대로 둔다
        this.value = value == null ? "" : value.strip();
    }

    public void changeOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
