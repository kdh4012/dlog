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
class ResumeItemApiTest {

    @Autowired
    MockMvc mvc;

    private List<Integer> ids() throws Exception {
        String body = mvc.perform(get("/api/resume-items")).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$[*].id");
    }

    private Integer create(String section, String label, String value) throws Exception {
        String body = mvc.perform(post("/api/resume-items").contentType(MediaType.APPLICATION_JSON).content("""
                        {"section":" %s ","label":" %s ","value":"%s"}""".formatted(section, label, value)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    @Test
    void 생성_수정_삭제() throws Exception {
        Integer id = create("인적사항", "영문 이름", "Hong Gildong");
        String body = mvc.perform(get("/api/resume-items")).andReturn().getResponse().getContentAsString();
        assertThat((List<String>) JsonPath.read(body, "$[?(@.id == " + id + ")].section")).containsExactly("인적사항");

        mvc.perform(put("/api/resume-items/" + id).contentType(MediaType.APPLICATION_JSON).content("""
                        {"section":"인적사항","label":"영문 이름","value":"  줄1\\n  줄2  "}"""))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.value").value("줄1\n  줄2"));

        mvc.perform(delete("/api/resume-items/" + id)).andExpect(status().isNoContent());
        assertThat(ids()).doesNotContain(id);
        mvc.perform(delete("/api/resume-items/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void 한번에_붙여넣으면_입력_순서대로_맨_뒤에_붙는다() throws Exception {
        Integer first = create("학력", "대학교", "가나대학교");
        String body = mvc.perform(post("/api/resume-items/bulk").contentType(MediaType.APPLICATION_JSON).content("""
                        {"items":[{"section":"연봉","label":"현재","value":"1"},
                                  {"section":"연봉","label":"희망","value":"2"}]}"""))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        List<Integer> created = JsonPath.read(body, "$[*].id");

        List<Integer> all = ids();
        assertThat(all.indexOf(first)).isLessThan(all.indexOf(created.get(0)));
        assertThat(all.indexOf(created.get(0))).isLessThan(all.indexOf(created.get(1)));
    }

    @Test
    void 위아래로_순서를_바꾼다() throws Exception {
        Integer a = create("병역", "A", "1");
        Integer b = create("병역", "B", "2");

        mvc.perform(put("/api/resume-items/" + b + "/move?direction=-1")).andExpect(status().isNoContent());
        List<Integer> all = ids();
        assertThat(all.indexOf(b)).isLessThan(all.indexOf(a));
    }

    @Test
    void 구분이나_항목_이름이_없으면_400() throws Exception {
        mvc.perform(post("/api/resume-items").contentType(MediaType.APPLICATION_JSON).content("""
                        {"section":"","label":"x","value":"y"}"""))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/resume-items/bulk").contentType(MediaType.APPLICATION_JSON).content("""
                        {"items":[{"section":"a","label":"","value":"y"}]}"""))
                .andExpect(status().isBadRequest());
    }
}
