"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { ArrowRight, UserRound } from "lucide-react";

export default function AccountNav() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <span className="nav-auth-loading" aria-label="Checking account" />;
  }

  if (!session?.user) {
    return (
      <>
        <Link href="/login" className="login-link">
          Log in
        </Link>
        <Link href="/register" className="nav-button">
          Start planning <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        className="login-link logout-link"
        onClick={() => void signOut({ redirectTo: "/" })}
      >
        Log out
      </button>
      <Link href="/profile" className="profile-link" aria-label="Open profile">
        <UserRound size={19} aria-hidden="true" />
      </Link>
      <Link href="/#planner" className="nav-button">
        Start planning <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </>
  );
}
