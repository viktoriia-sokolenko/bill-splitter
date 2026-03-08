"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createGroup, createUser } from "@/src/lib/graphql";
import GroupForm from "@/components/GroupForm";
import Header from "@/components/Header";
import { useUser } from "@/src/context/UserContext";

const API_URL = process.env.API_URL || "http://127.0.0.1:8000/graphql";

type Status = "idle" | "submitting" | "success" | "error";

export default function AddGroupPage() {
  const router = useRouter();

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const { user } = useUser();

  const handleAddGroup = async (group: { name: string; members: string[] }) => {
  if (status === "submitting" || status === "success") return;

  if (!user) {
    setError("You must be logged in to create a group");
    return;
  }

  setStatus("submitting");

  try {
    const { name, members } = group;

    const memberIds: string[] =
      members.length > 0
        ? await Promise.all(
            members.map((memberName) =>
              createUser(memberName, null).then((user) => user.id)
            )
          )
        : [];

    const createdGroup = await createGroup(name, user.id, memberIds);

    if (!createdGroup) {
      throw new Error("Failed to create group");
    }
    setStatus("success");
    router.push(`/group/${createdGroup.id}`);
  } catch (e) {
    setError(e instanceof Error ? e.message : "Failed to add group");
    setStatus("error");
  }
};

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460] px-8 py-8 text-[#e8e8e8]">
      <main className="mx-auto max-w-[600px]">
        <Header label="Back to Groups" username={user?.username || "Guest"} />
        <h1 className="mb-6 text-3xl font-bold tracking-tight">
          <span className="bg-gradient-to-r from-[#00d9ff] to-[#00ff88] bg-clip-text text-transparent">
            Create New Group
          </span>
        </h1>

        {error && (
          <div className="mb-4 rounded-xl bg-red-500/20 px-4 py-3 text-red-300">
            {error}
          </div>
        )}

        <GroupForm onSubmit={handleAddGroup} />
      </main>
    </div>
  );
}