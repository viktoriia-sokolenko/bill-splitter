package com.billsplit.app.data;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface GroupMemberRepository extends JpaRepository<GroupMember, Long> {
  List<GroupMember> findAll();
  boolean existsByGroupIdAndUserId(Long groupId, Long userId);
  void deleteByGroupIdAndUserId(Long groupId, Long userId);
}
