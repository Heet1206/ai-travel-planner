
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";

import getMongoClient from "./lib/mongodb-client";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,

  session: {
    strategy: "jwt",
  },

  providers: [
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

        const client = await getMongoClient();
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
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
      }

      if (trigger === "update" && session && typeof session.name === "string") {
        const trimmedName = session.name.trim();
        if (trimmedName.length >= 2 && trimmedName.length <= 60) {
          token.name = trimmedName;
        }
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.id as string;
      }
      if (session.user && typeof token.name === "string") {
        session.user.name = token.name;
      }

      return session;
    },
  },

  pages: {
    signIn: "/login",
  },
});
