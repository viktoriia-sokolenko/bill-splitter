import { useState } from "react";

type GroupFormProps = {
  onSubmit: (group: { name: string; leader: string; members: string[] }) => void;
  initialName?: string;
  initialLeader?: string;
  initialGroupMembers?: string[];
};

export default function GroupForm({
  onSubmit,
  initialName,
  initialLeader,
  initialGroupMembers,
}: GroupFormProps) {
  const isEditMode = Boolean(initialName);

  const [name, setName] = useState(initialName ?? "");
  const [leader, setLeader] = useState(initialLeader ?? "");
  const [members, setMembers] = useState<string[]>(initialGroupMembers ?? []);
  const [memberInput, setMemberInput] = useState("");

  const addMembersFromInput = () => {
    const newMembers = memberInput
      .split(",")
      .map((m) => m.trim())
      .filter((m) => m.length > 0 && !members.includes(m));

    if (newMembers.length > 0) {
      setMembers([...members, ...newMembers]);
    }

    setMemberInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addMembersFromInput();
    }
  };

  const removeMember = (index: number) => {
    setMembers(members.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const pendingMembers = memberInput
      .split(",")
      .map((m) => m.trim())
      .filter((m) => m.length > 0);

    const allMembers = [...members, ...pendingMembers];

    onSubmit({
      name,
      members: allMembers,
      leader: leader,
    });
  };

  return (
    <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-white/10 bg-white/5 px-6 py-6 space-y-5"
        >
        <div>
            <label className="block text-sm font-medium mb-1 text-white/70">
            Group Name
            </label>

            <input
            type="text"
            value={name}
            required
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter group name"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[#e8e8e8] placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#00d9ff]"
            />
        </div>

        <div>
            <label className="block text-sm font-medium mb-1 text-white/70">
            Group Leader
            </label>

            <input
            type="text"
            value={leader}
            required
            onChange={(e) => setLeader(e.target.value)}
            placeholder="Enter leader name"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[#e8e8e8] placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#00d9ff]"
            />
        </div>

        <div>
            <label className="block text-sm font-medium mb-2 text-white/70">
            Group Members
            </label>

            <div className="rounded-lg border border-white/10 bg-white/5 p-2 flex flex-wrap gap-2">
            {members.map((member, index) => (
                <span
                key={index}
                className="flex items-center bg-white/10 text-[#e8e8e8] text-sm px-2 py-1 rounded-md"
                >
                {member}

                <button
                    type="button"
                    onClick={() => removeMember(index)}
                    className="ml-1 text-white/60 hover:text-white"
                >
                    ×
                </button>
                </span>
            ))}

            <input
                type="text"
                value={memberInput}
                onChange={(e) => setMemberInput(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={addMembersFromInput}
                className="flex-1 min-w-[120px] bg-transparent outline-none text-[#e8e8e8] placeholder-white/40"
                placeholder="Add member"
            />
            </div>

            <p className="text-xs text-white/40 mt-1">
            Press Enter or comma to add members
            </p>
        </div>

        <button
            type="submit"
            className="w-full rounded-lg bg-gradient-to-r from-[#00d9ff] to-[#00ff88] py-2 font-semibold text-black hover:opacity-90 transition cursor-pointer"
        >
            {isEditMode ? "Update Group" : "Create Group"}
        </button>
    </form>
  );
}