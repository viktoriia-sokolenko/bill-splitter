package com.billsplit.app.service;

import com.billsplit.app.data.User;
import com.billsplit.app.data.UserRepository;
import com.billsplit.app.data.Group;
import com.billsplit.app.data.GroupMember;
import com.billsplit.app.data.GroupMemberRepository;
import com.billsplit.app.data.GroupRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

import org.springframework.transaction.annotation.Transactional;


@Service
@Transactional
public class GroupService {

  private final GroupRepository groupRepository;
  private final UserRepository userRepository;
  private final GroupMemberRepository groupMemberRepository;

  public GroupService(GroupRepository groupRepository, UserRepository userRepository, GroupMemberRepository groupMemberRepository) {
    this.groupRepository = groupRepository;
    this.userRepository = userRepository;
    this.groupMemberRepository = groupMemberRepository;
  }

  public List<Group> getGroupsByUserId(Long userId) {
    return groupRepository.findByMembersUserId(userId);
  }

  public Optional<Group> getGroupById(Long groupId) {
    return groupRepository.findById(groupId);
  }

  public Group createGroup(String name, Long leaderId, List<Long> memberIds) {
   User leader = userRepository.findById(leaderId)
        .orElseThrow(() -> new RuntimeException("User not found"));

    Group group = new Group(name, leader);
    group.addMember(leader);

    for (Long memberId : memberIds) {
        User user = userRepository.findById(memberId)
            .orElseThrow(() -> new RuntimeException("User not found"));

        group.addMember(user);
    }
    return groupRepository.save(group);
  }

  public Boolean deleteGroup(Long groupId) {
    if (!groupRepository.existsById(groupId)) {
        return false;
    }
    groupRepository.deleteById(groupId);
    return true;
  }

  public Group editGroup(Long groupId, String name, List<Long> memberIds) {
    Group group = groupRepository.findById(groupId)
        .orElseThrow(() -> new RuntimeException("Group not found"));

    if (name != null) {
        group.setName(name);
    }

    if (memberIds != null) {
        group.getMembers().clear();
        for (Long memberId : memberIds) {
            User user = userRepository.findById(memberId)
                .orElseThrow(() -> new RuntimeException("User not found"));
            group.addMember(user);
        }
    }
    return groupRepository.save(group);
  }

  public Group addMemberToGroup(Long groupId, Long userId) {
    Group group = groupRepository.findById(groupId)
        .orElseThrow(() -> new RuntimeException("Group not found"));
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new RuntimeException("User not found"));
    
    group.addMember(user);
    return groupRepository.save(group);
  }

  public Group removeMemberFromGroup(Long groupId, Long userId) {
      Group group = groupRepository.findById(groupId)
          .orElseThrow(() -> new RuntimeException("Group not found"));

      User user = userRepository.findById(userId)
          .orElseThrow(() -> new RuntimeException("User not found"));

      group.removeMember(user);
      return groupRepository.save(group);
  }
}