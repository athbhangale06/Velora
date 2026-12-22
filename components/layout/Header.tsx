import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getCategories } from "@/services/catalog";
import { HeaderClient } from "./HeaderClient";

export async function Header() {
  await connection();
  const [categories, user] = await Promise.all([
    getCategories(false),
    getCurrentUser(),
  ]);

  const userSummary = user
    ? {
        name: user.name,
        email: user.email,
        role: user.role,
      }
    : null;

  return <HeaderClient categories={categories} user={userSummary} />;
}
