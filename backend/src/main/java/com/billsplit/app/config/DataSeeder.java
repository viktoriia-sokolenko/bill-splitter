package com.billsplit.app.config;

import com.billsplit.app.data.Bill;
import java.time.Instant;
import com.billsplit.app.data.Group;
import com.billsplit.app.data.GroupRepository;
import com.billsplit.app.data.Item;
import com.billsplit.app.data.User;
import com.billsplit.app.data.UserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements ApplicationRunner {

    private final GroupRepository groupRepository;
    private final UserRepository userRepository;
    private final com.billsplit.app.data.BillRepository billRepository;

    public DataSeeder(GroupRepository groupRepository, UserRepository userRepository,
        com.billsplit.app.data.BillRepository billRepository) {
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
        this.billRepository = billRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (groupRepository.findAll().isEmpty()) {
            User leader = new User("Default Leader", null);
            leader = userRepository.save(leader);
            Group group = new Group("Mock Bill Group", leader);
            group.addMember(leader);
            group = groupRepository.save(group);

            Bill bill = new Bill();
            bill.setGroup(group);
            bill.setStatus("OPEN");
            bill.setTotal(45.00);
            bill.setCreatedAt(Instant.now());
            bill.setTax(3.60);
            bill.setTip(9.00);
            bill = billRepository.save(bill);

            Item burger = new Item();
            burger.setName("Burger");
            burger.setPrice(15.00);
            burger.setQuantity(1);
            burger.setStatus("available");
            burger.setBill(bill);
            bill.getItems().add(burger);

            Item fries = new Item();
            fries.setName("Fries");
            fries.setPrice(8.00);
            fries.setQuantity(1);
            fries.setStatus("available");
            fries.setBill(bill);
            bill.getItems().add(fries);

            Item soda = new Item();
            soda.setName("Soda");
            soda.setPrice(3.00);
            soda.setQuantity(1);
            soda.setStatus("available");
            soda.setBill(bill);
            bill.getItems().add(soda);

            Item salad = new Item();
            salad.setName("Salad");
            salad.setPrice(10.00);
            salad.setQuantity(1);
            salad.setStatus("available");
            salad.setBill(bill);
            bill.getItems().add(salad);

            billRepository.save(bill);
        }
    }
}
