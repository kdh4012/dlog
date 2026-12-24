package com.dlog.study;

import com.dlog.global.error.BusinessException;
import com.dlog.global.error.ErrorCode;
import com.dlog.study.dto.StudyCardRequest;
import com.dlog.study.dto.StudyCardResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StudyCardService {

    private final StudyCardRepository repository;

    /** 등록일자 최신순. category 가 null 이면 전체 */
    public List<StudyCardResponse> getAll(StudyCategory category) {
        List<StudyCard> cards = category == null
                ? repository.findAllByOrderByRegisteredAtDescIdDesc()
                : repository.findAllByCategoryOrderByRegisteredAtDescIdDesc(category);
        return cards.stream().map(StudyCardResponse::from).toList();
    }

    public StudyCardResponse get(Long id) {
        return StudyCardResponse.from(findById(id));
    }

    @Transactional
    public StudyCardResponse create(StudyCardRequest r) {
        StudyCard card = StudyCard.builder()
                .category(r.category())
                .stage(r.stage())
                .title(r.title())
                .content(r.content())
                .registeredAt(r.registeredAt())
                .build();
        return StudyCardResponse.from(repository.save(card));
    }

    @Transactional
    public StudyCardResponse update(Long id, StudyCardRequest r) {
        StudyCard card = findById(id);
        card.update(r.category(), r.stage(), r.title(), r.content(), r.registeredAt());
        return StudyCardResponse.from(card);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    private StudyCard findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.STUDY_CARD_NOT_FOUND));
    }
}
