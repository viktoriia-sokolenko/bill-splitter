"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import {
    addMemberToGroup,
    type Bill,
    type Item,
    claimItem,
    fetchBill,
    searchItems,
} from "../../../lib/graphql";
import { useParams } from "next/dist/client/components/navigation";
import { useUser } from "@/src/context/UserContext";
import Header from "@/components/Header";
import { Client } from "@stomp/stompjs";
import ItemCard from "@/components/ItemCard";


export default function BillPage() {
    const params = useParams();
    const billId = params.billId as string;

    const [bill, setBill] = useState<Bill | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [processingError, setProcessingError] = useState<string | null>(null);
    const [streamComplete, setStreamComplete] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [searchResults, setSearchResults] = useState<Item[] | null>(null);
    const searchTimer = useRef<NodeJS.Timeout | null>(null);

    const { user } = useUser();

    const groupId = bill?.group.id;

    const loadBill = useCallback(async () => {
        try {
            setError(null);
            const bill = await fetchBill(billId);
            setBill(bill);
            console.log("Fetched bill:", bill);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to load bill");
            setBill(null);
        } finally {
            setLoading(false);
        }
    }, [billId]);

    useEffect(() => {
        loadBill();
    }, [loadBill]);

    const hasAttemptedAddUser = useRef(false);

    useEffect(() => {
        const addUserToGroup = async () => {
            if (!bill || !user) return;

            if (bill.groupMembers.some((m) => m.username === user.username)) {
                return;
            }

            try {
                const changedGroup = await addMemberToGroup(bill.group.id, user.id);
                console.log("Added user to group:", changedGroup);
            } catch (e) {
                setError(e instanceof Error ? e.message : "Failed to add user to group");
            }
        };

        if (!bill || !user) return;
        if (hasAttemptedAddUser.current) return;

        console.log("Attempting to add user to group if not a member");

        hasAttemptedAddUser.current = true;
        addUserToGroup();
    }, [bill, user]);

    const formattedDate =
        bill?.createdAt &&
        new Date(bill.createdAt).toLocaleDateString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
        });

    const statusColor = bill ? {
        PENDING: "bg-yellow-400",
        PROCESSING: "bg-orange-400",
        OPEN: "bg-green-400",
        SETTLED: "bg-blue-400",
    }[bill.status] ?? "bg-gray-400" : "bg-gray-400";

    const handleSearch = (value: string) => {
        setSearchQuery(value);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        if (!value.trim()) { setSearchResults(null); return; }
        searchTimer.current = setTimeout(async () => {
            try {
                const results = await searchItems(billId, value.trim());
                setSearchResults(results);
            } catch { setSearchResults(null); }
        }, 300);
    };

    const handleItemClaim = async (itemId: string) => {
        try {
            if (!user) {
                throw new Error("You must be logged in to claim an item");
            }
            const claimedItem = await claimItem(itemId, user?.id);
        
            if (!claimedItem) {
              throw new Error("Failed to claim item");
            }
            console.log("Claimed item:", claimedItem);
          } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to claim item");
          }
    }

    useEffect(() => {
        const client = new Client({
            brokerURL: "ws://localhost:8000/ws",
            reconnectDelay: 500,
            debug: (str) => {console.log("STOMP:", str);},
        });

        client.onConnect = () => {
            client.subscribe(`/topic/bills/${billId}`, (message) => {
                const payload = JSON.parse(message.body);
                console.log("Received WebSocket message:", payload);

                // Receipt processing streaming (from OcrWorker)
                if (payload.status === "ITEM_PARSED") {
                    const d = payload.data;
                    if (d?.id) {
                        setBill((prev) => {
                            if (!prev) return prev;
                            const existing = prev.items?.some((i) => i.id === String(d.id)) ?? false;
                            if (existing) return prev;
                            const newItem = {
                                id: String(d.id),
                                name: d.name ?? "Item",
                                price: Number(d.price ?? 0),
                                quantity: Number(d.quantity ?? 1),
                                status: d.status ?? "available",
                                claimedBy: null,
                            };
                            return { ...prev, items: [...(prev.items ?? []), newItem] };
                        });
                    }
                } else if (payload.status === "COMPLETED") {
                    const d = payload.data;
                    const totalFromPayload = d?.total != null ? Number(d.total) : null;
                    setBill((prev) => {
                        if (!prev) return prev;
                        return {
                            ...prev,
                            status: "OPEN",
                            total: totalFromPayload ?? prev.total,
                        };
                    });
                    setStreamComplete(true);
                    setProcessingError(null);
                } else if (payload.status === "FAILED") {
                    setProcessingError(payload.data?.error ?? "Receipt processing failed");
                }

                // Item claimed / locked (from ItemService)
                if (payload.eventType === "ITEM_CLAIMED") {
                    setBill((prev) => {
                        if (!prev) return prev;
                        const updatedItems = prev.items?.map((item) =>
                            item.id === payload.data.itemId ? { ...item, status: "claimed_full", claimedBy: payload.data.claimedBy } : item
                        );
                        return { ...prev, items: updatedItems };
                    });

                    setSearchResults((prev) => prev ? prev.map((item) =>
                        item.id === payload.data.itemId ? { ...item, status: "claimed_full", claimedBy: payload.data.claimedBy } : item
                    ) : null);
                
                
                } else if (payload.eventType === "ITEM_LOCKED") {
                    setBill((prev) => {
                        if (!prev) return prev;
                        const updatedItems = prev.items?.map((item) =>
                            item.id === payload.data.itemId ? { ...item, status: "locked" } : item
                        );
                        return { ...prev, items: updatedItems };
                    });

                    setSearchResults((prev) => prev ? prev.map((item) =>
                        item.id === payload.data.itemId ? { ...item, status: "claimed_full", claimedBy: payload.data.claimedBy } : item
                    ) : null);
                }
            });
        };

        client.onStompError = (frame) => {
            console.error("Broker error:", frame.headers["message"]);
        };

        client.activate();

        return () => {
            client.deactivate();
        };
    }, [billId]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460] px-8 py-8 text-[#e8e8e8]">
            <div className="mx-auto max-w-[600px]">
                <Header label="Back to Groups" username={user?.username || "Guest"} />

                {loading && (
                    <p className="text-center text-white/70">Loading bill…</p>
                )}

                {error && (
                    <p className="mb-4 rounded-xl bg-red-500/20 px-4 py-3 text-red-300">
                        {error}
                    </p>
                )}

                {!loading && bill && (
                    <>
                        <h1 className="mb-6 text-3xl font-bold tracking-tight">
                            <span className="bg-gradient-to-r from-[#00d9ff] to-[#00ff88] bg-clip-text text-transparent">
                                Bill #{bill.id}
                            </span>
                        </h1>

                        {(bill.status === "PENDING" || bill.status === "PROCESSING") && (
                            <p className="mb-4 rounded-xl bg-cyan-500/20 px-4 py-3 text-cyan-200">
                                Processing receipt… items will appear as they are parsed.
                            </p>
                        )}
                        {streamComplete && (
                            <p className="mb-4 rounded-xl bg-green-500/20 px-4 py-3 text-green-200">
                                Receipt processed.
                            </p>
                        )}
                        {processingError && (
                            <p className="mb-4 rounded-xl bg-red-500/20 px-4 py-3 text-red-300">
                                {processingError}
                            </p>
                        )}

                        <div className="mb-8 rounded-xl border border-white/10 bg-white/5 px-5 py-4">
                            <div className="flex justify-between mb-2">
                                <span className="text-white/70">Total</span>
                                <span className="font-semibold text-lg">
                                    {bill.total != null
                                        ? `$${bill.total.toFixed(2)}`
                                        : bill.items?.length
                                            ? `$${(bill.items.reduce((sum, i) => sum + i.price * (i.quantity || 1), 0)).toFixed(2)}`
                                            : "—"}
                                </span>
                            </div>

                            <div className="flex justify-between mb-2">
                                <span className="text-white/70">Status</span>
                                <span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusColor}`}>
                                    {bill.status}
                                </span>
                            </div>

                            <div className="flex justify-between mb-2">
                                <span className="text-white/70">Created</span>
                                <span className="text-white/90">{formattedDate}</span>
                            </div>

                            <div className="flex justify-between">
                                <span className="text-white/70">Group</span>
                                <Link href={`/group/${bill.group.id}`} className="text-blue-400 hover:underline transition-colors">
                                    {bill.group.name}
                                </Link>
                            </div>
                        </div>

                        <div>
                            <h2 className="mb-4 text-lg font-semibold text-white/80">
                                Bill Items
                                {(bill.status === "PENDING" || bill.status === "PROCESSING") && bill.items?.length !== undefined && (
                                    <span className="ml-2 text-sm font-normal text-white/60">
                                        ({bill.items.length} so far)
                                    </span>
                                )}
                            </h2>

                            <input
                                type="text"
                                placeholder="Search items (fuzzy match)…"
                                value={searchQuery}
                                onChange={(e) => handleSearch(e.target.value)}
                                className="mb-4 w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-white placeholder-white/40 outline-none focus:border-cyan-400"
                            />

                            {(searchResults ?? bill.items)?.length > 0 ? (
                                <div className="flex flex-col gap-3">
                                    {(searchResults ?? bill.items).map((item) => (
                                        <ItemCard
                                            key={item.id}
                                            item={item}
                                            onClaim={handleItemClaim}
                                            claimDisabled={bill.status !== "OPEN"}
                                        />
                                    ))}
                                </div>
                            ) : (bill.status === "PENDING" || bill.status === "PROCESSING") ? (
                                <p className="text-white/50">Waiting for items…</p>
                            ) : null}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
