package com.billsplit.app.data;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GroupRepository extends JpaRepository<Group, Long> {
  List<Group> findAll();
  List<Group> findByMembersUserId(Long userId);
}
