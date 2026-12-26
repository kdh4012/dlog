package com.dlog.career;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ResumeItemRepository extends JpaRepository<ResumeItem, Long> {

    List<ResumeItem> findAllByOrderBySortOrderAscIdAsc();

    /** 새 항목은 맨 뒤에 붙인다. 비어 있으면 0 */
    @Query("select coalesce(max(r.sortOrder), 0) from ResumeItem r")
    int findMaxSortOrder();
}
