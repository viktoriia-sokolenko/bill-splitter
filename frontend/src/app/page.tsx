"use client";
import Link from "next/link";

import { Group, fetchGroups } from "@/src/lib/graphql";
import { useEffect, useState } from "react";
import { useUser } from "../context/UserContext";

export default function Home() {
  const { user, deleteUser } = useUser();
  const username = user?.username || "Guest";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [groups, setGroups] = useState<Group[]>([]);
  useEffect (() => {
    if (!user) return;
    fetchGroups(user.id).then(setGroups).catch((e) => {
      setError("Failed to load groups");
      setGroups([]);
    });
    setLoading(false);
  }, [user]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460] px-8 py-8 text-[#e8e8e8]">
      <div className="mx-auto max-w-[600px]">
        <h1 className="mb-8 text-center text-4xl font-bold tracking-tight">
          <span className="bg-gradient-to-r from-[#00d9ff] to-[#00ff88] bg-clip-text text-transparent">
            Bill Split Gen Z
          </span>
        </h1>

        <p className="mb-6 text-center text-xl font-semibold text-[#00d9ff]">
          Welcome, {username}!
        </p>

        <div className="mb-10 flex justify-center gap-4">
          <Link
            href="/add-group"
            className="rounded-xl border-none px-6 py-3 text-base font-semibold text-[#0a0a0f] shadow-none transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] active:translate-y-0"
            style={{
              background: "linear-gradient(135deg, #00d9ff, #0099cc)",
            }}
          >
            Create Group
          </Link>
          <button
            type="button"
            className="rounded-xl border-2 border-white/20 bg-white/10 px-6 py-3 text-base font-semibold text-[#e8e8e8] transition-all duration-150 hover:-translate-y-0.5 hover:bg-white/20 hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] active:translate-y-0"
            onClick={deleteUser}
          >
            Log out
          </button>
        </div>

        <h2 className="mb-4 text-lg font-semibold text-white/80">
          Your Groups
        </h2>
        {error && <p className="text-red-500">{error}</p>}
        {loading ? (
          <p>Loading...</p>
        ) : (
        <div className="flex flex-col gap-3">
          {groups.map((group: Group) => (
            <Link
              key={group.id}
              href={`/group/${group.id}`}
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-4 text-left text-base font-medium text-[#e8e8e8] transition-all duration-150 hover:translate-x-1 hover:bg-white/10"
            >
              {group.name}
            </Link>
          ))}
        </div>
        )
        }
      </div>
    </div>
  );
}
