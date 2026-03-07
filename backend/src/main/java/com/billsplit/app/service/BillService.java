package com.billsplit.app.service;

import com.billsplit.app.data.Bill;
import com.billsplit.app.data.BillRepository;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class BillService {
  private static final String BILL_PROCESSING_EVENT_QUEUE = "bill_processing_event_queue";

  private final BillRepository billRepository;
  private final StringRedisTemplate redis;

  public BillService(BillRepository billRepository, StringRedisTemplate redis) {
    this.billRepository = billRepository;
    this.redis = redis;
  }

  public List<Bill> getAllBills() {
    return billRepository.findAllByOrderByCreatedAtDesc();
  }

  public List<Bill> getBillsByGroupId(Long groupId) {
    return billRepository.findByGroupIdOrderByCreatedAtDesc(groupId);
  }

  public Optional<Bill> getBillById(Long billId) {
    return billRepository.findById(billId);
  }

  // For now, just adds to the queue
  public Bill addBill(String event) {

    redis.opsForList().rightPush(BILL_PROCESSING_EVENT_QUEUE, event);

    System.out.println(" queued processing job for bill: " + event);

    return null;
  }
}
