"use client";

import { useEffect, useState } from "react";
import { createUser, User } from "@/src/lib/graphql";
import { useUser } from "@/src/context/UserContext";
import UsernamePrompt from "@/components/UsernamePrompt.tsx";

export default function UserInitializer({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, setUser, saveUser } = useUser();
  const [initialized, setInitialized] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("user");

    if (stored) {
      const parsedUser = JSON.parse(stored);
      if (parsedUser.username !== '') {
        setUser(parsedUser);
      }
    }

    setInitialized(true);
  }, [setUser]);

  const handleSubmit = async (username: string) => {
    try {
      const user: User = await createUser(username);
      saveUser(user);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to create user");
      return;
    }
  };

  if (!initialized) return null;

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a1a2e] via-[#16213e] to-[#0f3460] px-8 py-8 text-[#e8e8e8]">
        <h2 className="text-xl font-semibold text-white text-center mb-6">
            Welcome! Choose a username
        </h2>

        <UsernamePrompt onSubmit={handleSubmit} />
        {error && <p className="text-red-500 text-center">{error}</p>}
      </div>
    );
  }

  return <>{children}</>;
}