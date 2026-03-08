package com.billsplit.app.graphql;

import com.billsplit.app.data.Group;
import com.billsplit.app.data.GroupMember;
import com.billsplit.app.data.User;
import com.billsplit.app.service.GroupService;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

import java.util.List;

@Controller
public class GroupController {

    private final GroupService groupService;

    public GroupController(GroupService groupService) {
        this.groupService = groupService;
    }

    @QueryMapping
    public List<Group> groups(@Argument Long userId) {
        return groupService.getGroupsByUserId(userId);
    }

    @QueryMapping
    public Group group(@Argument Long groupId) {
        return groupService.getGroupById(groupId)
                .orElseThrow(() -> new RuntimeException("Group not found"));
    }

    @MutationMapping
    public Group createGroup(@Argument GroupInput input) {
        return groupService.createGroup(input.getName(), input.getLeaderId(), input.getMemberIds());
    }

    @MutationMapping
    public Group editGroup(@Argument Long groupId, @Argument EditGroupInput input) {
        return groupService.editGroup(groupId, input.getName(), input.getMemberIds());
    }

    @SchemaMapping(typeName = "Group", field = "members")
    public List<User> getMembers(Group group) {
        return group.getMembers()
                .stream()
                .map(GroupMember::getUser)
                .toList();
    }

    @MutationMapping
    public Boolean deleteGroup(@Argument Long groupId) {
        return groupService.deleteGroup(groupId);
    }

    @MutationMapping
    public Group addMemberToGroup(@Argument Long groupId, @Argument Long userId) {
        return groupService.addMemberToGroup(groupId, userId);
    }

    @MutationMapping
    public Group removeMemberFromGroup(@Argument Long groupId, @Argument Long userId) {
        return groupService.removeMemberFromGroup(groupId, userId);
    }
}
