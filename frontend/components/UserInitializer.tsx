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
  const { user, setUser } = useUser();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("user");

    if (stored) {
      setUser(JSON.parse(stored));
    }

    setInitialized(true);
  }, [setUser]);

  const handleSubmit = async (username: string) => {
    const user: User = await createUser(username, null);

    localStorage.setItem("user", JSON.stringify(user));
    setUser(user);
  };

  if (!initialized) return null;

  if (!user) {
    return (
      <div className="max-w-md mx-auto mt-20">
        <h2 className="text-xl font-semibold text-white mb-4 text-center">
          Welcome! Choose a username
        </h2>

        <UsernamePrompt onSubmit={handleSubmit} />
      </div>
    );
  }

  return <>{children}</>;
}