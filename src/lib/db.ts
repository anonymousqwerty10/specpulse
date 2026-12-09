import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

export function getDb() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
    maxUses: 1,
  });

  return new PrismaClient({ adapter });
}

const clientProxy = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (prop === "then") return undefined;
    const client = getDb();
    const value = Reflect.get(client, prop, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export const db = clientProxy;
export const prisma = clientProxy;
export default clientProxy;

