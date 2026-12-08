
// import { auth, signOut } from "@/auth";
import { auth, signOut } from "../../auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function DashboardPage() {
  return (
    <Suspense fallback={<main style={{ maxWidth: "700px", margin: "70px auto", padding: "20px" }}>Loading...</main>}>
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
    <main style={{ maxWidth: "700px", margin: "70px auto", padding: "20px" }}>
      <h1>Welcome to TripWise!</h1>

      <p>You are successfully logged in.</p>

      <div style={{ marginTop: "25px" }}>
        <p><strong>Name:</strong> {session.user.name}</p>
        <p><strong>Email:</strong> {session.user.email}</p>

        {session.user.image && (
          <img
            src={session.user.image}
            alt="Profile"
            width={80}
            height={80}
            style={{ borderRadius: "50%" }}
          />
        )}
      </div>

      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button
          type="submit"
          style={{
            marginTop: "25px",
            padding: "12px 25px",
            background: "#dc2626",
            color: "white",
            border: "none",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </form>
    </main>
  );
}
