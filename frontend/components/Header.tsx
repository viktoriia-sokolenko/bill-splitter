"use client";

import Link from "next/link";

type HeaderProps = {
  label: string;
  username: string;
  href?: string;
};

export default function Header({ label, username, href = "/" }: HeaderProps) {
  return (
    <div className="mb-6 flex items-center justify-between">
      <Link
        href={href}
        className="text-sm text-white/60 transition-colors hover:text-white/90"
      >
        ← {label}
      </Link>

      <span className="text-sm text-white/70">
        {username}
      </span>
    </div>
  );
}