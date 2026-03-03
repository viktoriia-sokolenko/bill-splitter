package com.billsplit.app.data;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ItemRepository extends JpaRepository<Item, Long> {

  /**
   * Atomically claim an item if it is available. Returns 1 if successful, 0 if
   * item was already claimed or doesn't exist. Prevents race conditions when
   * multiple users claim the same item simultaneously.
   */
  @Modifying(clearAutomatically = true)
  @Query("UPDATE Item i SET i.status = 'claimed_full', i.claimedBy = :user WHERE i.id = :itemId AND (i.status = 'available' OR i.status IS NULL)")
  int claimItemIfAvailable(@Param("itemId") Long itemId, @Param("user") User user);
}
