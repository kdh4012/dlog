-- 학습 노트를 '정리'(NOTE)와 '면접 질문'(INTERVIEW) 둘로 나눈다. 기존 카드는 모두 정리로 옮긴다.
-- 유형(types)·순서(sort_order)는 없애고, 수정 가능한 등록일자(registered_at)로 최신순 정렬한다.
UPDATE study_card SET category = 'NOTE';

ALTER TABLE study_card ADD COLUMN registered_at TIMESTAMP;
UPDATE study_card SET registered_at = created_at;
ALTER TABLE study_card ALTER COLUMN registered_at SET NOT NULL;

DROP INDEX idx_study_card_category;
ALTER TABLE study_card DROP COLUMN types;
ALTER TABLE study_card DROP COLUMN sort_order;

-- 질문/답 → 제목/내용
ALTER TABLE study_card RENAME COLUMN question TO title;
ALTER TABLE study_card RENAME COLUMN answer TO content;

CREATE INDEX idx_study_card_category ON study_card (category, registered_at);
