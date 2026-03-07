"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createGroup, createUser } from "@/src/lib/graphql";
import GroupForm from "@/components/GroupForm";

const API_URL = process.env.API_URL || "http://127.0.0.1:8000/graphql";

type Status = "idle" | "submitting" | "success" | "error";

export default function AddGroupPage() {
  const router = useRouter();

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);

  const handleAddGroup = async (group: { name: string; leader: string; members: string[] }) => {
  if (status === "submitting" || status === "success") return;

  setStatus("submitting");

  try {
    const { name, leader, members } = group;

    const leaderUser = await createUser(leader, null);

    const memberIds: string[] =
      members.length > 0
        ? await Promise.all(
            members.map((memberName) =>
              createUser(memberName, null).then((user) => user.id)
            )
          )
        : [];

    const createdGroup = await createGroup(name, leaderUser.id, memberIds);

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
    <main className="flex-1 p-8 max-w-2xl mx-auto bg-gray-50">
      <h1 className="text-2xl font-bold mb-6">Create New Group</h1>

      {error && (
        <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
          {error}
        </div>
      )}

      <GroupForm onSubmit={handleAddGroup} />
    </main>
  );
}