package com.dlog.schedule;

import com.dlog.asset.sync.FakeApiServer;
import com.dlog.asset.sync.FakeApiServer.Response;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class HolidayClientTest {

    private final FakeApiServer server = new FakeApiServer();

    @AfterEach
    void tearDown() {
        server.close();
    }

    private HolidayClient client(String key) {
        return new HolidayClient(new HolidayProperties(server.baseUrl(), key));
    }

    @Test
    void 여러_달을_합치고_휴일만_기간_안에서_고르며_달마다_캐시() {
        server.route("/getRestDeInfo", ex -> {
            String q = ex.getRequestURI().getRawQuery();
            if (q.contains("solMonth=02")) {
                return Response.ok("""
                        {"response":{"header":{"resultCode":"00","resultMsg":"NORMAL SERVICE."},
                         "body":{"items":{"item":[
                           {"dateKind":"01","dateName":"설날","isHoliday":"Y","locdate":20310122},
                           {"dateKind":"01","dateName":"대체공휴일","isHoliday":"Y","locdate":20310224},
                           {"dateKind":"01","dateName":"휴일 아님","isHoliday":"N","locdate":20310210}
                         ]},"totalCount":3}}}""");
            }
            if (q.contains("solMonth=03")) {
                // 한 건이면 배열이 아니라 객체로 온다
                return Response.ok("""
                        {"response":{"header":{"resultCode":"00","resultMsg":"OK"},
                         "body":{"items":{"item":{"dateName":"삼일절","isHoliday":"Y","locdate":20310301}},"totalCount":1}}}""");
            }
            // 공휴일 없는 달: items 가 빈 문자열
            return Response.ok("""
                    {"response":{"header":{"resultCode":"00","resultMsg":"OK"},"body":{"items":"","totalCount":0}}}""");
        });
        HolidayClient client = client("a+b/c=");

        var holidays = client.between(LocalDate.of(2031, 2, 15), LocalDate.of(2031, 4, 10));
        client.between(LocalDate.of(2031, 2, 15), LocalDate.of(2031, 4, 10));

        assertThat(holidays).extracting(HolidayClient.Holiday::name).containsExactly("대체공휴일", "삼일절");
        assertThat(server.count("GET /getRestDeInfo")).isEqualTo(3); // 2·3·4월 한 번씩, 두 번째는 캐시
        assertThat(server.requests.get(0)).contains("ServiceKey=a%2Bb%2Fc%3D").contains("solYear=2031").contains("_type=json");
    }

    @Test
    void 키가_없으면_호출하지_않고_오류면_빈_목록() {
        assertThat(client("").between(LocalDate.of(2031, 1, 1), LocalDate.of(2031, 1, 31))).isEmpty();
        assertThat(server.requests).isEmpty();

        server.route("/getRestDeInfo", ex -> Response.ok("""
                {"response":{"header":{"resultCode":"30","resultMsg":"SERVICE_KEY_IS_NOT_REGISTERED_ERROR"}}}"""));
        assertThat(client("k").between(LocalDate.of(2031, 1, 1), LocalDate.of(2031, 1, 31))).isEmpty();
    }
}
