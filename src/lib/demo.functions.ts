import { createServerFn } from "@tanstack/react-start";

// Fail closed for legacy callers: never create users, grant roles, seed data,
// or disclose credentials. The legacy account is banned through Auth Admin.
export const ensureDemoUser = createServerFn({ method: "POST" }).handler(async () => {
  throw new Error("Veřejné demo přihlášení je vypnuté.");
});
