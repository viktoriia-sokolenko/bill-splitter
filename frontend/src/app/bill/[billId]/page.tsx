"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
    type Bill,
    claimItem,
    fetchBill,
} from "../../../lib/graphql";
import { useParams } from "next/dist/client/components/navigation";
import { useUser } from "@/src/context/UserContext";
import Header from "@/components/Header";
import { Client } from "@stomp/stompjs";


export default function BillPage() {
    const params = useParams();
    const billId = params.billId as string;

    const [bill, setBill] = useState<Bill | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const { user } = useUser();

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
        });

        client.onConnect = () => {
            client.subscribe(`/topic/bills/${billId}`, (message) => {
                const data = JSON.parse(message.body);
                console.log("Received WebSocket message:", data);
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

                        <div className="mb-8 rounded-xl border border-white/10 bg-white/5 px-5 py-4">
                            <div className="flex justify-between mb-2">
                                <span className="text-white/70">Total</span>
                                <span className="font-semibold text-lg">
                                    ${bill.total?.toFixed(2)}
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

                        {bill.items && bill.items.length > 0 && (
                            <div>
                                <h2 className="mb-4 text-lg font-semibold text-white/80">
                                    Bill Items
                                </h2>

                                <div className="flex flex-col gap-3">
                                    {bill.items.map((item) => (
                                        <div
                                            key={item.id}
                                            className="rounded-xl border border-white/10 bg-white/5 px-5 py-4 flex justify-between"
                                        >
                                            <span>{item.name ?? "Unnamed item"}</span>
                                            <span>${item.price?.toFixed(2)}</span>
                                            <button
                                                type="button"
                                                onClick={() => handleItemClaim(item.id)}
                                                className="ml-4 rounded-lg bg-gradient-to-r from-[#00d9ff] to-[#00ff88] px-3 py-1 text-sm font-semibold text-black hover:opacity-90 transition"
                                            >
                                                Claim
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}
