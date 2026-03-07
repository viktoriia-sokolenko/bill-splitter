"use client";

import { useState } from "react";

type UsernameFormProps = {
  onSubmit: (username: string) => void;
};

export default function UsernamePrompt({ onSubmit }: UsernameFormProps) {
  const [username, setUsername] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(username);
  };

  return (
    <div className="max-w-md mx-auto mt-20">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-white/10 bg-white/5 px-6 py-6 space-y-5"
      >
        <div>
          <label className="block text-sm font-medium mb-1 text-white/70">
            Username
          </label>

          <input
            type="text"
            value={username}
            required
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter a username"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-[#e8e8e8] placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-[#00d9ff]"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-lg bg-gradient-to-r from-[#00d9ff] to-[#00ff88] py-2 font-semibold text-black hover:opacity-90 transition cursor-pointer"
        >
          Continue
        </button>
      </form>
    </div>
  );
}