import { PrismaClient, Role, JobType, ApplicationStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { faker } from '@faker-js/faker';
import { PrismaNeon } from '@prisma/adapter-neon';
import 'dotenv/config';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is not set in environment');
}

const adapter = new PrismaNeon({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Starting rich seed...');

  const hashed = await bcrypt.hash('password123', 10);

  // Create admin
  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: 'Admin',
      email: 'admin@example.com',
      password: hashed,
      role: Role.ADMIN,
    },
  });

  const NUM_EMPLOYERS = 8;
  const NUM_CANDIDATES = 50;
  const JOBS_PER_COMPANY = 6;

  const createdCompanies: { id: number }[] = [];
  const createdJobs: { id: number }[] = [];

  // Create Employers and Companies
  for (let i = 0; i < NUM_EMPLOYERS; i++) {
    const name = faker.person.fullName();
    const email = faker.internet
      .email({ firstName: name.split(' ')[0] })
      .toLowerCase();

    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        name,
        email,
        password: hashed,
        role: Role.EMPLOYER,
      },
    });

    const company = await prisma.company.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        name: `${faker.company.name()} ${faker.location.city()}`,
        description: faker.company.catchPhrase(),
        website: faker.internet.url(),
        location: faker.location.city(),
        logoUrl: faker.image.url(),
      },
    });

    createdCompanies.push({ id: company.id });

    // create jobs for this company
    for (let j = 0; j < JOBS_PER_COMPANY; j++) {
      const job = await prisma.job.create({
        data: {
          companyId: company.id,
          title: faker.animal.type() + ' ' + faker.hacker.verb(),
          description: faker.lorem.paragraph(),
          location: faker.location.city(),
          type: faker.helpers.arrayElement(Object.values(JobType)) as JobType,
          salary: `${faker.number.int({ min: 40, max: 200 })}k`,
          tags: faker.helpers.arrayElements(
            [
              'React',
              'TypeScript',
              'Node.js',
              'Go',
              'Python',
              'Postgres',
              'AWS',
              'Docker',
            ],
            faker.number.int({ min: 1, max: 4 }),
          ),
        },
      });
      createdJobs.push({ id: job.id });
    }
  }

  // Create Candidates and Profiles
  const candidateIds: number[] = [];
  for (let i = 0; i < NUM_CANDIDATES; i++) {
    const name = faker.person.fullName();
    const email = faker.internet
      .email({ firstName: name.split(' ')[0] })
      .toLowerCase();

    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        name,
        email,
        password: hashed,
        role: Role.CANDIDATE,
      },
    });

    await prisma.profile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        userId: user.id,
        bio: faker.lorem.sentence(),
        resumeUrl: faker.internet.url(),
        location: faker.location.city(),
        skills: faker.helpers.arrayElements(
          [
            'JavaScript',
            'TypeScript',
            'React',
            'Node.js',
            'Python',
            'Docker',
            'SQL',
          ],
          faker.number.int({ min: 1, max: 5 }),
        ),
      },
    });

    candidateIds.push(user.id);
  }

  // Create random applications: each candidate applies to 1-5 random jobs
  for (const userId of candidateIds) {
    const applicationsCount = faker.number.int({ min: 1, max: 5 });
    const availableJobs = [...createdJobs];

    for (let k = 0; k < applicationsCount; k++) {
      if (!availableJobs.length) break;
      const idx = faker.number.int({ min: 0, max: availableJobs.length - 1 });
      const job = availableJobs.splice(idx, 1)[0];

      try {
        await prisma.application.create({
          data: {
            jobId: job.id,
            userId,
            coverNote: faker.lorem.sentences(2),
            status: faker.helpers.arrayElement(
              Object.values(ApplicationStatus),
            ) as ApplicationStatus,
          },
        });
      } catch (e: any) {
        // ignore unique constraint errors
        if (e?.code !== 'P2002') throw e;
      }
    }
  }

  console.log('Rich seed finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
