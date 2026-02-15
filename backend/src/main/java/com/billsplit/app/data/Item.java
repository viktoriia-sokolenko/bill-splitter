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
}