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
      className="max-w-md mx-auto p-6 bg-white rounded-xl shadow space-y-5"
    >

      <div>
        <label className="block text-sm font-medium mb-1">Group Name</label>
        <input
          type="text"
          value={name}
          required
          onChange={(e) => setName(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter group name"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">Group Leader</label>
        <input
          type="text"
          value={leader}
          required
          onChange={(e) => setLeader(e.target.value)}
          className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Enter leader name"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">
          Group Members
        </label>

        <div className="border rounded-lg p-2 flex flex-wrap gap-2">
          {members.map((member, index) => (
            <span
              key={index}
              className="flex items-center bg-blue-100 text-blue-800 text-sm px-2 py-1 rounded"
            >
              {member}
              <button
                type="button"
                onClick={() => removeMember(index)}
                className="ml-1 text-blue-600 hover:text-blue-900"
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
            className="flex-1 min-w-[120px] outline-none"
          />
        </div>

        <p className="text-xs text-gray-500 mt-1">
          Press Enter or comma to add members
        </p>
      </div>

      <button
        type="submit"
        className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition cursor-pointer"
      >
        {isEditMode ? "Update Group" : "Create Group"}
      </button>
    </form>
  );
}