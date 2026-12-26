-- 지원 현황의 '직무'를 '도메인'(예: 반도체 MES, 핀테크)으로 바꾼다. DOMAIN 은 SQL 예약어라 business_domain 으로 둔다
ALTER TABLE job_application RENAME COLUMN position TO business_domain;
