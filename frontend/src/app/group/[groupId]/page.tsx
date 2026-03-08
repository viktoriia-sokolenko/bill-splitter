"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchGroup,
  createUser,
  addMemberToGroup,
  type Group as GroupType,
  type User,
} from "../../../lib/graphql";
import { uploadReceipt } from "@/src/lib/api";
import { useParams } from "next/dist/client/components/navigation";
import BillCard from "@/components/BillCard";
import Header from "@/components/Header";
import { useUser } from "@/src/context/UserContext";


export default function GroupPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.groupId as string;

  const [group, setGroup] = useState<GroupType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [uploadSubmitting, setUploadSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user } = useUser();

  const isLeader = user?.id && group?.leader?.id && user.id === group.leader.id;
  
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

  const handleInvite = async () => {
    const username = newMemberName.trim();
    if (!username || !group) return;
    if (username === group.leader?.username || group.members.some((m) => m.username === username)) {
      setInviteError("User is already in the group");
      return;
    }
    setInviteError(null);
    setInviteSubmitting(true);
    try {
      const user = await createUser(username, null);
      await addMemberToGroup(group.id, user.id);
      const updated = await fetchGroup(group.id);
      setGroup(updated);
      setNewMemberName("");
      setShowInviteModal(false);
    } catch (e) {
      setInviteError(e instanceof Error ? e.message : "Failed to add member");
    } finally {
      setInviteSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    setShowInviteModal(false);
    setNewMemberName("");
    setInviteError(null);
  };

  const handleImportReceiptClick = () => {
    setUploadError(null);
    fileInputRef.current?.click();
  };

  const handleReceiptFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !group) return;
    e.target.value = "";

    setUploadError(null);
    setUploadSubmitting(true);
    try {
      const { billId } = await uploadReceipt(group.id, file);
      router.push(`/bill/${billId}`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload receipt");
    } finally {
      setUploadSubmitting(false);
    }
  };

  const members: User[] = group?.members ?? [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460] px-8 py-8 text-[#e8e8e8]">
      <div className="mx-auto max-w-[600px]">
        <Header label="Back to Groups" username={user?.username || "Guest"} />

        {loading && (
          <p className="text-center text-white/70">Loading group…</p>
        )}
        {error && (
          <p className="mb-4 rounded-xl bg-red-500/20 px-4 py-3 text-red-300">
            {error}
          </p>
        )}
        {!loading && group && (
          <>
            <h1 className="mb-10 text-3xl font-bold tracking-tight">
              <span className="bg-gradient-to-r from-[#00d9ff] to-[#00ff88] bg-clip-text text-transparent">
                {group.name}
              </span>
            </h1>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={handleReceiptFileChange}
              disabled={uploadSubmitting}
            />

            {uploadError && (
              <p className="mb-4 rounded-xl bg-red-500/20 px-4 py-3 text-red-300">
                {uploadError}
              </p>
            )}

            <div className="mb-6 flex flex-wrap gap-3">
              {isLeader && (
                <button
                  type="button"
                  onClick={handleImportReceiptClick}
                  disabled={uploadSubmitting}
                  className="rounded-xl border-none px-6 py-3 text-base font-semibold text-[#0a0a0f] shadow-none transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0"
                  style={{
                    background: "linear-gradient(135deg, #00ff88, #00cc6a)",
                  }}
                >
                  {uploadSubmitting ? "Uploading…" : "Import Receipt"}
                </button>
              )}
              {isLeader && (
                <Link href={`/edit-group/${group.id}`} className="rounded-xl border-none px-6 py-3 text-base font-semibold text-[#0a0a0f] shadow-none transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0" style={{ background: "linear-gradient(135deg, #00d9ff, #0099cc)" }}>
                  Edit Group
                </Link>
              )}
              <button
                type="button"
                onClick={() => setShowInviteModal(true)}
                className="rounded-xl border-none px-6 py-3 text-base font-semibold text-[#0a0a0f] shadow-none transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_4px_20px_rgba(0,0,0,0.3)] active:translate-y-0"
                style={{
                  background: "linear-gradient(135deg, #00d9ff, #0099cc)",
                }}
              >
                Invite to group
              </button>
            </div>

            {group.leader && (
              <div className="mb-6">
                <h2 className="mb-4 text-lg font-semibold text-white/80">
                  Group Leader
                </h2>
                <div
                      key={group.leader.id}
                      className="rounded-xl border border-white/10 bg-white/5 px-5 py-4 text-base font-medium text-[#e8e8e8]"
                    >
                      {group.leader.username ?? "Unnamed"}
                </div>
              </div>
            )}

            <div className="mb-6">
              <h2 className="mb-4 text-lg font-semibold text-white/80">
                Group Members
              </h2>
              <div className="flex flex-col gap-3">
                {members.map((user) => (
                  <div
                    key={user.id}
                    className="rounded-xl border border-white/10 bg-white/5 px-5 py-4 text-base font-medium text-[#e8e8e8]"
                  >
                    {user.username ?? "Unnamed"}
                  </div>
                ))}
              </div>
            </div>

            {group.bills && group.bills.length > 0 && (
              <div className="mb-6">
                <h2 className="mb-4 text-lg font-semibold text-white/80">
                  Bills
                </h2>
                <div className="flex flex-col gap-3">
                  {group.bills.map((bill) => (
                    <Link key={bill.id} href={`/bill/${bill.id}`} className="no-underline">
                      <BillCard key={bill.id} bill={bill}/>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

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
            {inviteError && (
              <p className="mb-3 text-sm text-red-400">{inviteError}</p>
            )}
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
              disabled={inviteSubmitting}
            />
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={inviteSubmitting}
                className="rounded-xl border border-white/20 bg-transparent px-4 py-2 font-semibold text-[#e8e8e8] transition-colors hover:bg-white/10 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInvite}
                disabled={!newMemberName.trim() || inviteSubmitting}
                className="rounded-xl border-none px-4 py-2 font-semibold text-[#0a0a0f] disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: "linear-gradient(135deg, #00d9ff, #0099cc)",
                }}
              >
                {inviteSubmitting ? "Adding…" : "Add"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
