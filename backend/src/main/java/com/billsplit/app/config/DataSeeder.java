package com.billsplit.app.config;

import com.billsplit.app.data.Group;
import com.billsplit.app.data.GroupRepository;
import com.billsplit.app.data.User;
import com.billsplit.app.data.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements ApplicationRunner {

    private final GroupRepository groupRepository;
    private final UserRepository userRepository;

    public DataSeeder(GroupRepository groupRepository, UserRepository userRepository) {
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (groupRepository.findAll().isEmpty()) {
            User leader = new User("Default Leader", null);
            leader = userRepository.save(leader);
            Group group = new Group("Mock Bill Group", leader);
            group.addMember(leader);
            groupRepository.save(group);
        }
    }
}
