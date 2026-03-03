package com.billsplit.app.data;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;


@Entity

public class Item {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private Double price;
    private Integer quantity;
    private String status;

    @ElementCollection
    private List<String> tags = new ArrayList<>();

    @ManyToOne
    private User claimedBy;

    @ManyToOne
    private Bill bill;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Double getPrice() { return price; }
    public void setPrice(Double price) { this.price = price; }
    public Integer getQuantity() { return quantity; }
    public void setQuantity(Integer quantity) { this.quantity = quantity; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public List<String> getTags() { return tags; }
    public void setTags(List<String> tags) { this.tags = tags; }
    public User getClaimedBy() { return claimedBy; }
    public void setClaimedBy(User claimedBy) { this.claimedBy = claimedBy; }
    public Bill getBill() { return bill; }
    public void setBill(Bill bill) { this.bill = bill; }
}