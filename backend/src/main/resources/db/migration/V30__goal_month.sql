-- 월별 목표: goal_month 가 비어 있으면 연간 목표, 1~12 면 그 달의 목표
ALTER TABLE goal ADD COLUMN goal_month INT;
CREATE INDEX idx_goal_year_month ON goal (goal_year, goal_month);
