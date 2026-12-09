"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { ArrowRight, UserRound } from "lucide-react";

export default function AccountNav({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <span className="nav-auth-loading" aria-label="Checking account" />;
  }

  if (!session?.user) {
    return (
      <>
        <Link href="/login" className="login-link" onClick={onNavigate}>
          Login
        </Link>
        <Link href="/register" className="nav-button" onClick={onNavigate}>
          Register <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </>
    );
  }

  return (
    <>
      <Link href="/my-trips" className="login-link" onClick={onNavigate}>
        My Trips
      </Link>
      <Link
        href="/profile"
        className="profile-nav-link"
        aria-label="Profile"
        onClick={onNavigate}
      >
        <UserRound size={16} aria-hidden="true" />
        <span>Profile</span>
      </Link>
      <button
        type="button"
        className="login-link logout-link"
        onClick={() => {
          onNavigate?.();
          void signOut({ redirectTo: "/" });
        }}
      >
        Logout
      </button>
    </>
  );
}
