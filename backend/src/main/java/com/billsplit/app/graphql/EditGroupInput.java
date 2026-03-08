package com.billsplit.app.graphql;

import java.util.List;


public class EditGroupInput {
  private String name;
  private List<Long> memberIds;

  public EditGroupInput() {
  }

  public String getName() {
    return name;
  }

  public void setName(String name) {
    this.name = name;
  }

  public List<Long> getMemberIds() {
    return memberIds;
  }

  public void setMemberIds(List<Long> memberIds) {
    this.memberIds = memberIds;
  }

}
