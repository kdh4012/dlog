package com.dlog.schedule;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** 다른 테스트의 지원 기록·일기가 섞이지 않도록 아무도 쓰지 않는 2031년으로 조회한다 */
@SpringBootTest(properties = "dlog.admin.auto-login=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ScheduleApiTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    ScheduleEventRepository repository;

    @AfterEach
    void cleanUp() {
        repository.deleteAll();
    }

    private Integer create(String json) throws Exception {
        String body = mvc.perform(post("/api/schedule/events").contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void 일정_추가_수정_삭제와_기간_조회는_날짜_시각_순() throws Exception {
        Integer late = create("{\"date\":\"2031-03-10\",\"time\":\"15:00\",\"title\":\"면접\"}");
        create("{\"date\":\"2031-03-10\",\"title\":\" 하루 종일 \"}");
        create("{\"date\":\"2031-03-02\",\"time\":\"09:30\",\"title\":\"병원\"}");
        create("{\"date\":\"2031-05-01\",\"title\":\"기간 밖\"}");

        mvc.perform(get("/api/schedule").param("from", "2031-03-01").param("to", "2031-03-31"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.events.length()").value(3))
                .andExpect(jsonPath("$.events[0].title").value("병원"))
                .andExpect(jsonPath("$.events[1].title").value("하루 종일")) // 시각 없음이 먼저
                .andExpect(jsonPath("$.events[2].title").value("면접"))
                .andExpect(jsonPath("$.deadlines").isArray())
                .andExpect(jsonPath("$.diaries").isArray())
                .andExpect(jsonPath("$.holidays").isArray()); // 테스트에는 키가 없어 비어 있다

        mvc.perform(put("/api/schedule/events/" + late).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"2031-03-11\",\"time\":\"14:00\",\"title\":\"2차 면접\",\"memo\":\"판교\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("2차 면접"))
                .andExpect(jsonPath("$.time").value("14:00:00"))
                .andExpect(jsonPath("$.memo").value("판교"));

        mvc.perform(delete("/api/schedule/events/" + late)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/schedule/events/" + late)).andExpect(status().isNotFound());
    }

    @Test
    void 기간_일정은_일부만_걸쳐도_조회되고_마지막날이_앞서면_하루_일정() throws Exception {
        // 3/28~4/3 접수 기간: 4월 달력에도 보인다
        create("{\"date\":\"2031-03-28\",\"endDate\":\"2031-04-03\",\"title\":\"접수\"}");
        Integer one = create("{\"date\":\"2031-04-10\",\"endDate\":\"2031-04-09\",\"title\":\"하루\"}");

        mvc.perform(get("/api/schedule").param("from", "2031-04-01").param("to", "2031-04-30"))
                .andExpect(jsonPath("$.events.length()").value(2))
                .andExpect(jsonPath("$.events[0].title").value("접수"))
                .andExpect(jsonPath("$.events[0].endDate").value("2031-04-03"))
                .andExpect(jsonPath("$.events[1].endDate").doesNotExist());
        mvc.perform(get("/api/schedule").param("from", "2031-04-04").param("to", "2031-04-08"))
                .andExpect(jsonPath("$.events.length()").value(0));
        mvc.perform(delete("/api/schedule/events/" + one)).andExpect(status().isNoContent());
    }

    @Test
    void 기간이_거꾸로거나_너무_길면_400() throws Exception {
        mvc.perform(get("/api/schedule").param("from", "2031-03-31").param("to", "2031-03-01"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/schedule").param("from", "2031-01-01").param("to", "2031-06-01"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void 제목이_없으면_400() throws Exception {
        mvc.perform(post("/api/schedule/events").contentType(MediaType.APPLICATION_JSON).content("{\"date\":\"2031-03-01\",\"title\":\"\"}"))
                .andExpect(status().isBadRequest());
    }
}
