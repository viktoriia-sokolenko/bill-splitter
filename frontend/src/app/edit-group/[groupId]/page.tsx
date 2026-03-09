"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { editGroup, createUser, fetchGroup, Group } from "@/src/lib/graphql";
import GroupForm from "@/components/GroupForm";
import Header from "@/components/Header";
import { useUser } from "@/src/context/UserContext";

type Status = "idle" | "submitting" | "success" | "error";

export default function EditGroupPage() {
    const params = useParams();
    const router = useRouter();
    const groupId = params.groupId as string;

    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState<Status>("idle");
    const [loading, setLoading] = useState(true);

    const { user } = useUser();
    const [group, setGroup] = useState<Group | null>(null);

    const loadGroup = useCallback(async () => {
        try {
            setError(null);
            const group = await fetchGroup(groupId);
            setGroup(group);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to load group");
            setGroup(null);
        } finally {
            setLoading(false);
        }
    }, [groupId]);

    useEffect(() => {
        loadGroup();
    }, [loadGroup, groupId]);

    const handleUpdateGroup = async (form: { name: string; members: string[] }) => {
        if (!group || !user) return;
        if (status === "submitting" || status === "success") return;
        setStatus("submitting");

        try {
            setError(null);
            const memberIds =
                form.members.length > 0
                    ? await Promise.all(
                            form.members.map((username) =>
                                createUser(username).then((u) => u.id)
                            )
                        )
                    : [];
            const updatedGroup = await editGroup(group.id, form.name, memberIds);
            if (!updatedGroup) {
                throw new Error("Failed to update group");
            }
            setStatus("success");
            router.push(`/group/${group.id}`);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Failed to update group");
        } finally {
            setStatus("idle");
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460] px-8 py-8 text-[#e8e8e8]">
            <main className="mx-auto max-w-[600px]">
                <Header label="Back to Groups" username={user?.username || "Guest"} />
                {loading && (
                    <p className="text-center text-white/70">Loading group…</p>
                )}
                <h1 className="mb-6 text-3xl font-bold tracking-tight">
                    <span className="bg-gradient-to-r from-[#00d9ff] to-[#00ff88] bg-clip-text text-transparent">
                        Edit Group
                    </span>
                </h1>

                {error && (
                    <div className="mb-4 rounded-xl bg-red-500/20 px-4 py-3 text-red-300">
                        {error}
                    </div>
                )}

                {group && (
                    <GroupForm
                        onSubmit={handleUpdateGroup}
                        initialName={group.name}
                        initialGroupMembers={group.members.map((m) => m.username)}
                    />
                )}
            </main>
        </div>
    );
}
