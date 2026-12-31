-- 여러 날에 걸친 일정 (예: 시험 접수 기간). 비어 있으면 하루 일정
ALTER TABLE schedule_event ADD COLUMN end_date DATE;
