-- 면접 질문을 기술면접(TECH)·최종면접(FINAL)으로 나눈다. 정리(NOTE) 카드는 비워 둔다
ALTER TABLE study_card ADD COLUMN stage VARCHAR(20);
UPDATE study_card SET stage = 'TECH' WHERE category = 'INTERVIEW';
