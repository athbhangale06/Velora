/**
 * Explicit admin bootstrap script.
 * Reads BOOTSTRAP_ADMIN_EMAIL from environment, creates or locates the Supabase
 * Auth user via Admin API, and upserts their Profile with Role.ADMIN.
 * There is NO public path to become ADMIN.
 */
import { createClient } from "@supabase/supabase-js";
import { PrismaClient, Role } from "@prisma/client";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const prisma = new PrismaClient();

async function main() {
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!email) {
    throw new Error("BOOTSTRAP_ADMIN_EMAIL environment variable is required.");
  }
  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required."
    );
  }

  const supabase = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: listData, error: listError } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listError) {
    throw new Error(`Failed to list Supabase users: ${listError.message}`);
  }

  let user = listData.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (!user) {
    const tempPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD?.trim();
    if (!tempPassword || tempPassword.length < 12) {
      throw new Error(
        "BOOTSTRAP_ADMIN_PASSWORD (min 12 chars) is required when creating a new admin account."
      );
    }
    const { data: created, error: createError } =
      await supabase.auth.admin.createUser({
        email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { name: "VELORA Admin" },
      });
    if (createError || !created.user) {
      throw new Error(`Failed to create admin auth user: ${createError?.message}`);
    }
    user = created.user;
    console.log(
      `Created Supabase Auth admin user for ${email}. Rotate the password on first login.`
    );
  }

  await prisma.profile.upsert({
    where: { id: user.id },
    update: { role: Role.ADMIN, email },
    create: {
      id: user.id,
      email,
      name: "VELORA Admin",
      role: Role.ADMIN,
    },
  });

  console.log(`Profile ${email} (${user.id}) is now Role.ADMIN.`);
}

main()
  .catch((err) => {
    console.error("Admin bootstrap failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
