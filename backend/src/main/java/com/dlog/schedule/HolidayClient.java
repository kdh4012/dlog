package com.dlog.schedule;

import com.dlog.asset.sync.ExternalApiClients;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 월별 공휴일 조회 (대체공휴일·선거일 포함, isHoliday=Y 만). 자주 바뀌지 않으므로 달마다 12시간 캐시하고,
 * 실패하면 10분 동안 빈 목록을 돌려줘 달력 조회를 막지 않는다.
 */
@Slf4j
@Component
public class HolidayClient {

    private static final Duration CACHE_TTL = Duration.ofHours(12);
    private static final Duration FAILURE_TTL = Duration.ofMinutes(10);
    private static final DateTimeFormatter YMD = DateTimeFormatter.BASIC_ISO_DATE;

    public record Holiday(LocalDate date, String name) {
    }

    private record Cached(List<Holiday> holidays, Instant expiresAt) {
    }

    private final HolidayProperties properties;
    private final RestClient client;
    private final Map<YearMonth, Cached> cache = new ConcurrentHashMap<>();

    public HolidayClient(HolidayProperties properties) {
        this.properties = properties;
        this.client = ExternalApiClients.create(properties.baseUrl());
    }

    /** from~to 사이의 공휴일 (날짜순). 키가 없으면 빈 목록 */
    public List<Holiday> between(LocalDate from, LocalDate to) {
        if (!properties.hasApiKey()) {
            return List.of();
        }
        List<Holiday> result = new ArrayList<>();
        for (YearMonth m = YearMonth.from(from); !m.isAfter(YearMonth.from(to)); m = m.plusMonths(1)) {
            for (Holiday h : month(m)) {
                if (!h.date().isBefore(from) && !h.date().isAfter(to)) {
                    result.add(h);
                }
            }
        }
        return result;
    }

    private List<Holiday> month(YearMonth m) {
        Cached c = cache.get(m);
        if (c != null && Instant.now().isBefore(c.expiresAt())) {
            return c.holidays();
        }
        try {
            List<Holiday> holidays = fetch(m);
            cache.put(m, new Cached(holidays, Instant.now().plus(CACHE_TTL)));
            return holidays;
        } catch (RuntimeException e) {
            log.warn("공휴일 조회 실패 ({}): {}", m, e.getMessage());
            cache.put(m, new Cached(List.of(), Instant.now().plus(FAILURE_TTL)));
            return List.of();
        }
    }

    /**
     * 응답: {"response":{"header":{"resultCode":"00"},"body":{"items":{"item":[...] 또는 {...}}}}}.
     * 공휴일이 없는 달은 items 가 빈 문자열("")로 와서 고정 DTO 대신 Map 으로 읽는다.
     */
    private List<Holiday> fetch(YearMonth m) {
        Map<String, Object> body;
        try {
            body = client.get()
                    .uri(b -> b.path("/getRestDeInfo")
                            .queryParam("ServiceKey", "{key}")
                            .queryParam("solYear", m.getYear())
                            .queryParam("solMonth", "%02d".formatted(m.getMonthValue()))
                            .queryParam("numOfRows", 50)
                            .queryParam("_type", "json")
                            .build(properties.apiKey())) // 키의 +, /, = 를 인코딩해서 보낸다
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {
                    });
        } catch (RestClientException e) {
            throw new IllegalStateException("HTTP 오류: " + e.getMessage(), e);
        }
        Map<String, Object> response = map(body == null ? null : body.get("response"));
        Map<String, Object> header = map(response.get("header"));
        if (!"00".equals(String.valueOf(header.get("resultCode")))) {
            throw new IllegalStateException(header.get("resultCode") + " " + header.get("resultMsg"));
        }
        Object items = map(response.get("body")).get("items");
        Object item = items instanceof Map<?, ?> im ? im.get("item") : null;
        Collection<?> list = item instanceof Collection<?> col ? col : item == null ? List.of() : List.of(item);
        List<Holiday> holidays = new ArrayList<>();
        for (Object o : list) {
            Map<String, Object> h = map(o);
            if (!"Y".equals(String.valueOf(h.get("isHoliday")))) {
                continue;
            }
            LocalDate date = LocalDate.parse(String.valueOf(h.get("locdate")), YMD); // 숫자 20270207 로 온다
            holidays.add(new Holiday(date, String.valueOf(h.get("dateName")).strip()));
        }
        return holidays;
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> map(Object o) {
        return o instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    }
}
