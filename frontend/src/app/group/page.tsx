"use client";

import { useState } from "react";
import Link from "next/link";

const INITIAL_MEMBERS = [
  "Alex Chen",
  "Jordan Rivera",
  "Sam Kim",
  "Taylor Morgan",
  "Casey Nguyen",
];

export default function GroupPage() {
  const [members, setMembers] = useState<string[]>(INITIAL_MEMBERS);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");

  const handleInvite = () => {
    const trimmed = newMemberName.trim();
    if (trimmed) {
      setMembers((prev) => [...prev, trimmed]);
      setNewMemberName("");
      setShowInviteModal(false);
    }
  };

  const handleCloseModal = () => {
    setShowInviteModal(false);
    setNewMemberName("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460] px-8 py-8 text-[#e8e8e8]">
      <div className="mx-auto max-w-[600px]">
        <Link
          href="/"
          className="mb-6 inline-block text-sm text-white/60 transition-colors hover:text-white/90"
        >
          ← Back to groups
        </Link>

        <h1 className="mb-10 text-3xl font-bold tracking-tight">
          <span className="bg-gradient-to-r from-[#00d9ff] to-[#00ff88] bg-clip-text text-transparent">
            Bill Group: Mock Bill Group
          </span>
        </h1>

        <button
          type="button"
          onClick={() => setShowInviteModal(true)}
          className="mb-6 rounded-xl border-none px-6 py-3 text-base font-semibold text-[#0a0a0f] shadow-none transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] active:translate-y-0"
          style={{
            background: "linear-gradient(135deg, #00d9ff, #0099cc)",
          }}
        >
          Invite to group
        </button>

        <h2 className="mb-4 text-lg font-semibold text-white/80">
          Group Members
        </h2>
        <div className="flex flex-col gap-3">
          {members.map((name) => (
            <div
              key={name}
              className="rounded-xl border border-white/10 bg-white/5 px-5 py-4 text-base font-medium text-[#e8e8e8]"
            >
              {name}
            </div>
          ))}
        </div>
      </div>

      {/* Invite modal */}
      {showInviteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={handleCloseModal}
          onKeyDown={(e) => e.key === "Escape" && handleCloseModal()}
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-modal-title"
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#1a1a2e] p-6 shadow-xl ring-1 ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="invite-modal-title"
              className="mb-4 text-xl font-semibold text-white"
            >
              Add member
            </h2>
            <input
              type="text"
              value={newMemberName}
              onChange={(e) => setNewMemberName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleInvite();
              }}
              placeholder="Enter name"
              className="mb-6 w-full rounded-xl border border-white/20 bg-white/5 px-4 py-3 text-[#e8e8e8] placeholder:text-white/40 focus:border-[#00d9ff] focus:outline-none focus:ring-1 focus:ring-[#00d9ff]"
              autoFocus
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseModal}
                className="rounded-xl border border-white/20 bg-transparent px-4 py-2 font-semibold text-[#e8e8e8] transition-colors hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInvite}
                disabled={!newMemberName.trim()}
                className="rounded-xl border-none px-4 py-2 font-semibold text-[#0a0a0f] disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, #00d9ff, #0099cc)",
                }}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
