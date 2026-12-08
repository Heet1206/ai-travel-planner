
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import bcrypt from "bcryptjs";
import { z } from "zod";

// import clientPromise from "@/lib/mongodb-client";
import clientPromise from "./lib/mongodb-client";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,

  adapter: MongoDBAdapter(clientPromise, {
    databaseName: "tripwise",
  }),

  session: {
    strategy: "jwt",
  },

  providers: [
    Google,

    Credentials({
      name: "Email and Password",

      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials) {
        const parsed = z
          .object({
            email: z.string().email(),
            password: z.string().min(8),
          })
          .safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;

        const client = await clientPromise;
        const db = client.db("tripwise");

        const user = await db.collection("users").findOne({
          email: email.toLowerCase(),
        });

        if (!user || typeof user.passwordHash !== "string") {
          return null;
        }

        const passwordMatches = await bcrypt.compare(
          password,
          user.passwordHash
        );

        if (!passwordMatches) {
          return null;
        }

        return {
          id: user._id.toString(),
          name: user.name ?? "TripWise User",
          email: user.email,
          image: user.image ?? null,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.id as string;
      }

      return session;
    },
  },

  pages: {
    signIn: "/login",
  },
});
