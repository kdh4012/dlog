package com.dlog.career;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 이직 > 지원서 정보. /api/** 규칙에 따라 관리자만 접근한다 */
@RestController
@RequestMapping("/api/resume-items")
@RequiredArgsConstructor
public class ResumeItemController {

    private final ResumeItemService service;

    @GetMapping
    public List<ResumeItemResponse> getAll() {
        return service.getAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ResumeItemResponse create(@Valid @RequestBody ResumeItemRequest request) {
        return service.create(request);
    }

    /** 한 번에 붙여 넣기 */
    @PostMapping("/bulk")
    @ResponseStatus(HttpStatus.CREATED)
    public List<ResumeItemResponse> createAll(@Valid @RequestBody ResumeItemBulkRequest request) {
        return service.createAll(request.items());
    }

    @PutMapping("/{id}")
    public ResumeItemResponse update(@PathVariable Long id, @Valid @RequestBody ResumeItemRequest request) {
        return service.update(id, request);
    }

    /** direction: -1 위로, 1 아래로 */
    @PutMapping("/{id}/move")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void move(@PathVariable Long id, @RequestParam int direction) {
        service.move(id, direction);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
