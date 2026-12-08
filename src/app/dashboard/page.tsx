
// import { auth, signOut } from "@/auth";
import { auth, signOut } from "../../auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Compass, LogOut } from "lucide-react";
import ThemeSwitcher from "../components/theme-switcher";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="dashboard-page">
          <p className="dashboard-loading">Loading your space...</p>
        </main>
      }
    >
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <main className="dashboard-page">
      <article className="dashboard-card">
        <div className="dashboard-topbar">
          <Link href="/" className="dashboard-home-link">
            <ArrowLeft size={15} aria-hidden="true" />
            Back to TripWise
          </Link>
          <ThemeSwitcher />
        </div>

        <div className="dashboard-brand-mark">
          <Compass size={21} aria-hidden="true" />
        </div>
        <p className="dashboard-eyebrow">YOUR JOURNEY, YOUR WAY</p>
        <h1>Welcome back, {session.user.name || "traveler"}.</h1>
        <p>
          You&apos;re all signed in. Your next little escape is waiting to be
          planned.
        </p>

        <div className="dashboard-user">
          <div className="dashboard-avatar">
            {session.user.image ? (
              <Image
                src={session.user.image}
                alt=""
                width={56}
                height={56}
                unoptimized
              />
            ) : (
              (session.user.name?.[0] || session.user.email?.[0] || "T").toUpperCase()
            )}
          </div>
          <div>
            <p>Signed in as</p>
            <strong>{session.user.email}</strong>
          </div>
        </div>

        <div className="dashboard-actions">
          <Link href="/#planner" className="dashboard-plan-link">
            Start planning
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button type="submit" className="dashboard-logout">
              <LogOut size={15} aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </article>
    </main>
  );
}
