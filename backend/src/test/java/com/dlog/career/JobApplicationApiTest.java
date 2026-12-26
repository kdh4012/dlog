package com.dlog.career;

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

@SpringBootTest(properties = "dlog.admin.auto-login=true")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class JobApplicationApiTest {

    @Autowired
    MockMvc mvc;

    private Integer create(String company, String appliedOn) throws Exception {
        String body = mvc.perform(post("/api/job-applications").contentType(MediaType.APPLICATION_JSON).content("""
                        {"company":" %s ","domain":"반도체 MES","appliedOn":"%s"}""".formatted(company, appliedOn)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void 생성_수정_삭제_결과가_없으면_진행중() throws Exception {
        Integer id = create("가나다전자", "2026-11-03");
        mvc.perform(get("/api/job-applications/" + id))
                .andExpect(jsonPath("$.company").value("가나다전자"))
                .andExpect(jsonPath("$.result").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.deadline").doesNotExist())
                .andExpect(jsonPath("$.memo").value(""));

        mvc.perform(put("/api/job-applications/" + id).contentType(MediaType.APPLICATION_JSON).content("""
                        {"company":"가나다전자","domain":"스마트팩토리","appliedOn":"2026-11-03","deadline":"2026-12-03",
                         "result":"FAILED_FIRST_INTERVIEW","memo":"라이브 코딩에서 막힘"}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result").value("FAILED_FIRST_INTERVIEW"))
                .andExpect(jsonPath("$.deadline").value("2026-12-03"))
                .andExpect(jsonPath("$.domain").value("스마트팩토리"))
                .andExpect(jsonPath("$.memo").value("라이브 코딩에서 막힘"));

        mvc.perform(delete("/api/job-applications/" + id)).andExpect(status().isNoContent());
        mvc.perform(get("/api/job-applications/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void 목록은_지원일_최신순() throws Exception {
        Integer old = create("예전회사", "2025-01-10");
        Integer recent = create("최근회사", "2026-12-01");

        String body = mvc.perform(get("/api/job-applications")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<Integer> ids = JsonPath.read(body, "$[*].id");
        assertThat(ids.indexOf(recent)).isLessThan(ids.indexOf(old));
    }

    @Test
    void 회사나_지원일이_없으면_400() throws Exception {
        mvc.perform(post("/api/job-applications").contentType(MediaType.APPLICATION_JSON).content("""
                        {"company":"","domain":"x","appliedOn":"2026-01-01"}"""))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/job-applications").contentType(MediaType.APPLICATION_JSON).content("""
                        {"company":"a","domain":"x"}"""))
                .andExpect(status().isBadRequest());
    }
}
