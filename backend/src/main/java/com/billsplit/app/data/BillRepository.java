package com.billsplit.app.data;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface BillRepository extends JpaRepository<Bill, Long> {
  List<Bill> findAllByOrderByCreatedAtDesc();
  List<Bill> findByGroupIdOrderByCreatedAtDesc(Long groupId);
}