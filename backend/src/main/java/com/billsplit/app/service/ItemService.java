package com.billsplit.app.service;

import com.billsplit.app.data.Item;
import com.billsplit.app.data.ItemRepository;
import com.billsplit.app.data.User;
import com.billsplit.app.data.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;

@Service
public class ItemService {

  private final ItemRepository itemRepository;
  private final UserRepository userRepository;
  private final SimpMessagingTemplate messagingTemplate;

  public ItemService(ItemRepository itemRepository, UserRepository userRepository,
      SimpMessagingTemplate messagingTemplate) {
    this.itemRepository = itemRepository;
    this.userRepository = userRepository;
    this.messagingTemplate = messagingTemplate;
  }

  /**
   * Claims an item for a user. Uses atomic DB update to prevent race conditions:
   * if two users claim the same item simultaneously, only one succeeds.
   *
   * @param itemId the item to claim
   * @param userId the user claiming the item
   * @return the updated item if successful
   * @throws IllegalArgumentException if item or user not found, or item already claimed
   */
  @Transactional
  public Item claimItem(Long itemId, Long userId) {
    User user = userRepository.findById(userId)
        .orElseThrow(() -> new IllegalArgumentException("User not found: " + userId));

    int updated = itemRepository.claimItemIfAvailable(itemId, user);
    if (updated == 0) {
      itemRepository.findById(itemId)
          .orElseThrow(() -> new IllegalArgumentException("Item not found: " + itemId));
      throw new IllegalArgumentException(
          "Item is already claimed by another user. Refresh to see the updated state.");
    }

    Item claimed = itemRepository.findById(itemId)
        .orElseThrow(() -> new IllegalStateException("Item not found after claim"));

    publishItemClaimed(claimed);
    return claimed;
  }

  private void publishItemClaimed(Item item) {
    if (item.getBill() == null) return;

    Long billId = item.getBill().getId();
    Map<String, Object> data = new HashMap<>();
    data.put("itemId", item.getId().toString());
    data.put("status", item.getStatus());
    if (item.getClaimedBy() != null) {
      data.put("claimedBy", Map.of(
          "id", item.getClaimedBy().getId().toString(),
          "username", item.getClaimedBy().getUsername() != null ? item.getClaimedBy().getUsername() : ""));
    }

    Map<String, Object> payload = new HashMap<>();
    payload.put("eventType", "ITEM_CLAIMED");
    payload.put("billId", billId.toString());
    payload.put("data", data);

    messagingTemplate.convertAndSend("/topic/bills/" + billId, payload);
  }
}
