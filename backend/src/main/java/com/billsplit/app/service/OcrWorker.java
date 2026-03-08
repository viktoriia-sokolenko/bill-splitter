package com.billsplit.app.service;

import com.billsplit.app.data.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.HashMap;
import java.util.Map;

@Component
public class OcrWorker {

    private static final String QUEUE_KEY = "bill_processing_event_queue";

    private final StringRedisTemplate redis;
    private final BillRepository billRepository;
    private final ItemRepository itemRepository;
    private final JobRepository jobRepository;
    private final OcrService ocrService;
    private final SimpMessagingTemplate messagingTemplate;

    public OcrWorker(StringRedisTemplate redis, BillRepository billRepository,
                     ItemRepository itemRepository, JobRepository jobRepository,
                     OcrService ocrService, SimpMessagingTemplate messagingTemplate) {
        this.redis = redis;
        this.billRepository = billRepository;
        this.itemRepository = itemRepository;
        this.jobRepository = jobRepository;
        this.ocrService = ocrService;
        this.messagingTemplate = messagingTemplate;
    }

    @Scheduled(fixedDelay = 1000)
    public void pollQueue() {
        String billIdStr = redis.opsForList().leftPop(QUEUE_KEY);
        if (billIdStr == null) return;

        Long billId = Long.parseLong(billIdStr);
        processReceipt(billId);
    }

    private void processReceipt(Long billId) {
        Bill bill = billRepository.findById(billId).orElse(null);
        if (bill == null) {
            System.err.println("OCR Worker: Bill not found: " + billId);
            return;
        }

        Job job = jobRepository.findAll().stream()
                .filter(j -> j.getBill().getId().equals(billId) && "PENDING".equals(j.getStatus()))
                .findFirst().orElse(null);

        if (job == null) {
            System.err.println("OCR Worker: No pending job for bill: " + billId);
            return;
        }

        job.setStatus("WORKING");
        bill.setStatus("PROCESSING");
        jobRepository.save(job);
        billRepository.save(bill);

        try {
            Path receiptPath = Paths.get(bill.getReceiptUrl());
            OcrService.ParsedReceipt parsed = ocrService.parseReceipt(receiptPath);

            for (OcrService.ParsedItem parsedItem : parsed.items) {
                Item item = new Item();
                item.setName(parsedItem.name);
                item.setPrice(parsedItem.price);
                item.setQuantity(parsedItem.quantity);
                item.setStatus("available");
                item.setBill(bill);
                item = itemRepository.save(item);

                publishItemParsed(bill.getId(), item);
            }

            if (parsed.total > 0) {
                bill.setTotal(parsed.total);
            } else if (!parsed.items.isEmpty()) {
                double sum = parsed.items.stream()
                    .mapToDouble(item -> item.price * item.quantity)
                    .sum();
                bill.setTotal(sum);
            }
            if (parsed.tax > 0) bill.setTax(parsed.tax);
            if (parsed.tip > 0) bill.setTip(parsed.tip);

            bill.setStatus("OPEN");
            job.setStatus("DONE");
            billRepository.save(bill);
            jobRepository.save(job);

            publishCompleted(bill.getId(), parsed.items.size(), bill.getTotal());

        } catch (Exception e) {
            bill.setStatus("FAILED");
            job.setStatus("FAILED");
            job.setJobLog(e.getMessage());
            billRepository.save(bill);
            jobRepository.save(job);

            publishFailed(bill.getId(), e.getMessage());
            System.err.println("OCR Worker failed for bill " + billId + ": " + e.getMessage());
        }
    }

    private void publishItemParsed(Long billId, Item item) {
        Map<String, Object> data = new HashMap<>();
        data.put("id", item.getId().toString());
        data.put("name", item.getName());
        data.put("price", item.getPrice());
        data.put("quantity", item.getQuantity());
        data.put("status", item.getStatus());

        Map<String, Object> payload = new HashMap<>();
        payload.put("status", "ITEM_PARSED");
        payload.put("billId", billId.toString());
        payload.put("data", data);

        messagingTemplate.convertAndSend("/topic/bills/" + billId, payload);
    }

    private void publishCompleted(Long billId, int itemCount, Double total) {
        Map<String, Object> data = new HashMap<>();
        data.put("total", total);
        data.put("itemCount", itemCount);

        Map<String, Object> payload = new HashMap<>();
        payload.put("status", "COMPLETED");
        payload.put("billId", billId.toString());
        payload.put("data", data);

        messagingTemplate.convertAndSend("/topic/bills/" + billId, payload);
    }

    private void publishFailed(Long billId, String error) {
        Map<String, Object> data = new HashMap<>();
        data.put("error", error);

        Map<String, Object> payload = new HashMap<>();
        payload.put("status", "FAILED");
        payload.put("billId", billId.toString());
        payload.put("data", data);

        messagingTemplate.convertAndSend("/topic/bills/" + billId, payload);
    }
}
