package com.dlog.schedule;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

/**
 * 공휴일: 공공데이터포털 '한국천문연구원_특일 정보'(getRestDeInfo). 포털의 일반 인증키를 쓰며,
 * 금 시세와 같은 키라도 이 API 를 따로 활용신청해야 호출된다. 키가 없거나 실패하면 공휴일 없이 달력만 보인다.
 */
@ConfigurationProperties("dlog.holiday")
public record HolidayProperties(
        @DefaultValue("https://apis.data.go.kr/B090041/openapi/service/SpcdeInfoService") String baseUrl,
        String apiKey
) {
    public HolidayProperties {
        // 요청할 때 다시 인코딩하므로 포털의 Encoding 키(%2F 등)는 미리 풀고, 복사하며 낀 공백은 지운다
        if (apiKey != null) {
            apiKey = apiKey.replaceAll("\\s+", "");
            if (apiKey.contains("%")) apiKey = URLDecoder.decode(apiKey, StandardCharsets.UTF_8);
        }
    }

    public boolean hasApiKey() {
        return apiKey != null && !apiKey.isBlank();
    }
}
