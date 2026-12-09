import { auth } from "../../auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Compass, UserRound } from "lucide-react";
import ThemeSwitcher from "../components/theme-switcher";

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <main className="account-page">
          <p className="account-loading">Loading your profile...</p>
        </main>
      }
    >
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const name = session.user.name?.trim() || "TripWise traveler";
  const initials = (
    session.user.name?.trim().charAt(0) ||
    session.user.email?.charAt(0) ||
    "T"
  ).toUpperCase();

  return (
    <main className="account-page">
      <article className="account-card profile-card">
        <div className="account-topbar">
          <Link href="/" className="account-home-link">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to TripWise
          </Link>
          <ThemeSwitcher />
        </div>

        <div className="account-brand-mark">
          <UserRound size={21} aria-hidden="true" />
        </div>
        <p className="account-eyebrow">YOUR ACCOUNT</p>
        <h1>Your profile</h1>
        <p>View the account details associated with your TripWise login.</p>

        <div className="profile-identity">
          <div className="account-avatar profile-avatar">
            {session.user.image ? (
              <Image
                src={session.user.image}
                alt={`${name}'s profile`}
                width={80}
                height={80}
                unoptimized
              />
            ) : (
              initials
            )}
          </div>
          <div>
            <h2>{name}</h2>
            <p>{session.user.email || "Email not available"}</p>
          </div>
        </div>

        <dl className="profile-details">
          <div>
            <dt>Name</dt>
            <dd>{name}</dd>
          </div>
          <div>
            <dt>Email address</dt>
            <dd>{session.user.email || "Not available"}</dd>
          </div>
          <div>
            <dt>Account</dt>
            <dd>
              <Compass size={15} aria-hidden="true" />
              TripWise
            </dd>
          </div>
        </dl>
      </article>
    </main>
  );
}
