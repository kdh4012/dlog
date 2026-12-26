package com.dlog.career;

import com.dlog.global.error.BusinessException;
import com.dlog.global.error.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class JobApplicationService {

    private final JobApplicationRepository repository;

    /** 지원일 최신순 */
    public List<JobApplicationResponse> getAll() {
        return repository.findAllByOrderByAppliedOnDescIdDesc().stream().map(JobApplicationResponse::from).toList();
    }

    public JobApplicationResponse get(Long id) {
        return JobApplicationResponse.from(findById(id));
    }

    @Transactional
    public JobApplicationResponse create(JobApplicationRequest r) {
        JobApplication saved = repository.save(JobApplication.builder()
                .company(r.company())
                .domain(r.domain())
                .appliedOn(r.appliedOn())
                .deadline(r.deadline())
                .result(r.result())
                .memo(r.memo())
                .build());
        return JobApplicationResponse.from(saved);
    }

    @Transactional
    public JobApplicationResponse update(Long id, JobApplicationRequest r) {
        JobApplication a = findById(id);
        a.update(r.company(), r.domain(), r.appliedOn(), r.deadline(), r.result(), r.memo());
        return JobApplicationResponse.from(a);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(findById(id));
    }

    private JobApplication findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new BusinessException(ErrorCode.JOB_APPLICATION_NOT_FOUND));
    }
}
