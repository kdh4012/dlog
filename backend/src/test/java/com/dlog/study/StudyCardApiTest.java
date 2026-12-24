package com.dlog.study;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** 다른 카드가 함께 들어 있을 수 있으므로, 테스트는 자기가 만든 카드 id 로만 검증한다 */
@SpringBootTest(properties = "dlog.admin.auto-login=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class StudyCardApiTest {

    @Autowired
    MockMvc mvc;

    private Integer create(String category, String title, String registeredAtJson) throws Exception {
        String body = mvc.perform(post("/api/study-cards").contentType(MediaType.APPLICATION_JSON).content("""
                        {"category":"%s","title":"%s","content":"**내용**","registeredAt":%s}"""
                        .formatted(category, title, registeredAtJson)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void 생성_수정_삭제() throws Exception {
        // 등록일자를 안 보내면 지금 시각으로 채운다
        Integer id = create("NOTE", "낙관적 락이란?", "null");
        mvc.perform(get("/api/study-cards/" + id))
                .andExpect(jsonPath("$.category").value("NOTE"))
                .andExpect(jsonPath("$.registeredAt").isNotEmpty());

        mvc.perform(put("/api/study-cards/" + id).contentType(MediaType.APPLICATION_JSON).content("""
                        {"category":"INTERVIEW","title":"수정된 제목","content":"수정된 내용","registeredAt":"2025-03-01T09:30:00"}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.category").value("INTERVIEW"))
                .andExpect(jsonPath("$.title").value("수정된 제목"))
                .andExpect(jsonPath("$.content").value("수정된 내용"))
                .andExpect(jsonPath("$.registeredAt").value("2025-03-01T09:30:00"));

        mvc.perform(delete("/api/study-cards/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/study-cards/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void 분류별_조회는_등록일자_최신순() throws Exception {
        Integer old = create("NOTE", "예전 글", "\"2024-01-01T00:00:00\"");
        Integer recent = create("NOTE", "최근 글", "\"2026-01-01T00:00:00\"");
        Integer interview = create("INTERVIEW", "면접 글", "null");

        String body = mvc.perform(get("/api/study-cards").param("category", "NOTE"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<Integer> ids = JsonPath.read(body, "$[*].id");
        List<String> categories = JsonPath.read(body, "$[*].category");

        assertThat(categories).containsOnly("NOTE");
        assertThat(ids).doesNotContain(interview);
        assertThat(ids.indexOf(recent)).isLessThan(ids.indexOf(old));
    }

    @Test
    void 면접_질문은_구분이_없으면_기술면접_정리는_구분을_비운다() throws Exception {
        Integer interview = create("INTERVIEW", "기본 구분", "null");
        mvc.perform(get("/api/study-cards/" + interview)).andExpect(jsonPath("$.stage").value("TECH"));

        mvc.perform(put("/api/study-cards/" + interview).contentType(MediaType.APPLICATION_JSON).content("""
                        {"category":"INTERVIEW","stage":"FINAL","title":"최종","content":"x"}"""))
                .andExpect(jsonPath("$.stage").value("FINAL"));

        // 정리로 옮기면 구분은 비운다
        mvc.perform(put("/api/study-cards/" + interview).contentType(MediaType.APPLICATION_JSON).content("""
                        {"category":"NOTE","stage":"FINAL","title":"정리","content":"x"}"""))
                .andExpect(jsonPath("$.stage").doesNotExist());
    }

    @Test
    void 제목이_비면_400() throws Exception {
        mvc.perform(post("/api/study-cards").contentType(MediaType.APPLICATION_JSON).content("""
                        {"category":"NOTE","title":"","content":"x"}"""))
                .andExpect(status().isBadRequest());
    }
}
