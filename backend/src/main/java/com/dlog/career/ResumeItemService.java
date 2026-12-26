package com.dlog.career;

import com.dlog.global.error.BusinessException;
import com.dlog.global.error.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ResumeItemService {

    private final ResumeItemRepository repository;

    public List<ResumeItemResponse> getAll() {
        return repository.findAllByOrderBySortOrderAscIdAsc().stream().map(ResumeItemResponse::from).toList();
    }

    @Transactional
    public ResumeItemResponse create(ResumeItemRequest r) {
        return ResumeItemResponse.from(save(r, repository.findMaxSortOrder() + 1));
    }

    /** 한 번에 붙여 넣은 여러 항목을 입력 순서대로 맨 뒤에 붙인다 */
    @Transactional
    public List<ResumeItemResponse> createAll(List<ResumeItemRequest> requests) {
        int order = repository.findMaxSortOrder();
        List<ResumeItemResponse> saved = new ArrayList<>();
        for (ResumeItemRequest r : requests) saved.add(ResumeItemResponse.from(save(r, ++order)));
        return saved;
    }

    @Transactional
    public ResumeItemResponse update(Long id, ResumeItemRequest r) {
        ResumeItem item = findById(id);
        item.update(r.section(), r.label(), r.value());
        return ResumeItemResponse.from(item);
    }

    /** 바로 위(-1)나 아래(+1) 항목과 순서를 맞바꾼다. 끝이면 그대로 둔다 */
    @Transactional
    public void move(Long id, int direction) {
        List<ResumeItem> all = repository.findAllByOrderBySortOrderAscIdAsc();
        int i = all.indexOf(findById(id));
        int j = i + (direction < 0 ? -1 : 1);
        if (j < 0 || j >= all.size()) return;
        // 순서값이 같은 항목이 있어도 확실히 바뀌도록 전체를 1부터 다시 매긴다
        ResumeItem a = all.get(i);
        all.set(i, all.get(j));
        all.set(j, a);
        for (int k = 0; k < all.size(); k++) all.get(k).changeOrder(k + 1);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    private ResumeItem save(ResumeItemRequest r, int sortOrder) {
        return repository.save(ResumeItem.builder()
                .section(r.section()).label(r.label()).value(r.value()).sortOrder(sortOrder).build());
    }

    private ResumeItem findById(Long id) {
        return repository.findById(id).orElseThrow(() -> new BusinessException(ErrorCode.RESUME_ITEM_NOT_FOUND));
    }
}
