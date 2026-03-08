package com.billsplit.app.graphql;

import com.billsplit.app.data.Bill;
import com.billsplit.app.data.GroupMember;
import com.billsplit.app.data.Item;
import com.billsplit.app.data.User;
import com.billsplit.app.data.Group;
import com.billsplit.app.service.BillService;
import com.billsplit.app.service.ItemService;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;

import com.billsplit.app.service.FuzzyMatch;

import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;

@Controller
public class BillController {

  private final BillService billService;
  private final ItemService itemService;

  public BillController(BillService billService, ItemService itemService) {
    this.billService = billService;
    this.itemService = itemService;
  }

  /** Return total for group page; use sum of items when total is null. */
  @SchemaMapping(typeName = "Bill", field = "total")
  public Double total(Bill bill) {
    if (bill.getTotal() != null && bill.getTotal() > 0) {
      return bill.getTotal();
    }
    List<Item> items = bill.getItems();
    if (items == null || items.isEmpty()) {
      return bill.getTotal();
    }
    double sum = items.stream()
        .mapToDouble(item -> (item.getPrice() != null ? item.getPrice() : 0) * (item.getQuantity() != null ? item.getQuantity() : 1))
        .sum();
    return sum;
  }

  @QueryMapping
  public List<Bill> bills() {
    return billService.getAllBills();
  }

  @QueryMapping
  public Bill bill(@Argument Long id) {
    return billService.getBillById(id)
        .orElseThrow(() -> new RuntimeException("Bill not found"));
  }

  @MutationMapping
  public Item claimItem(@Argument Long itemId, @Argument Long userId) {
    return itemService.claimItem(itemId, userId);
  }

  @QueryMapping
  public List<Item> searchItems(@Argument Long billId, @Argument String query) {
    Bill bill = billService.getBillById(billId)
        .orElseThrow(() -> new RuntimeException("Bill not found"));
    return bill.getItems().stream()
        .sorted(Comparator.comparingInt(item -> FuzzyMatch.score(item.getName(), query)))
        .collect(Collectors.toList());
  }

  @SchemaMapping(typeName = "Bill", field = "group")
  public Group getGroup(Bill bill) {
    return bill.getGroup();
  }

  @SchemaMapping(typeName = "Bill", field = "groupMembers")
  public List<User> getGroupMembers(Bill bill) {
    if (bill.getGroup() == null) {
      return List.of();
    }
    return bill.getGroup().getMembers().stream()
        .map(GroupMember::getUser)
        .collect(Collectors.toList());
  }

  @SchemaMapping(typeName = "Group", field = "bills")
  public List<Bill> bills(Group group) {
      return billService.getBillsByGroupId(group.getId());
  }
}
