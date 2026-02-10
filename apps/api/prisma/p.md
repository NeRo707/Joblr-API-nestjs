# Generate Prisma Client (after schema changes)
pnpm exec prisma generate

# Create a migration
pnpm exec prisma migrate dev --name migration_name

# Open Prisma Studio (GUI for your database)
pnpm exec prisma studio

# Reset database (dev only)
pnpm exec prisma migrate reset