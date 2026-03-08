package com.billsplit.app.data;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;


@Entity
@Table(name = "groups")

public class Group {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @ManyToOne
    private User leader;

    @OneToMany(mappedBy = "group", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<GroupMember> members = new ArrayList<>();

    @OneToMany(mappedBy = "group", cascade = CascadeType.ALL)
    private List<Bill> bills = new ArrayList<>();

    public Group() {
    }

    public Group(String name, User leader) {
      this.name = name;
      this.leader = leader;
    }

    public List<GroupMember> getMembers() {
        return members;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public User getLeader() { return leader; }
    public void setLeader(User leader) { this.leader = leader; }
    public void setMembers(List<GroupMember> members) { this.members = members; }

    public void addMember(User user) {
        boolean exists = members.stream()
            .anyMatch(m -> m.getUser().getId().equals(user.getId()));
        if (exists) return;
        members.add(new GroupMember(this, user));
    }

    public void removeMember(User user) {
        members.removeIf(m -> m.getUser().getId().equals(user.getId()));
    }
}
