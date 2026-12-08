import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { Stage } from '../src/prisma/prisma.enums';

const prisma = new PrismaClient();

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function main() {
  const passwordHash = await bcrypt.hash('secret123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'demo@jobtracker.dev' },
    update: {},
    create: {
      name: 'Demo Student',
      email: 'demo@jobtracker.dev',
      passwordHash,
    },
  });

  const sampleApps = [
    {
      company: 'Stripe',
      role: 'Full Stack Engineer',
      location: 'Bengaluru',
      salaryRange: '35-45 LPA',
      stage: Stage.OFFER,
      appliedDaysAgo: 21,
      transitions: [
        { from: null, to: Stage.APPLIED, daysAgo: 21 },
        { from: Stage.APPLIED, to: Stage.OA, daysAgo: 18 },
        { from: Stage.OA, to: Stage.INTERVIEW, daysAgo: 13 },
        { from: Stage.INTERVIEW, to: Stage.OFFER, daysAgo: 5 },
      ],
    },
    {
      company: 'Atlassian',
      role: 'Backend Engineer',
      location: 'Remote',
      salaryRange: '32-40 LPA',
      stage: Stage.INTERVIEW,
      appliedDaysAgo: 16,
      transitions: [
        { from: null, to: Stage.APPLIED, daysAgo: 16 },
        { from: Stage.APPLIED, to: Stage.OA, daysAgo: 12 },
        { from: Stage.OA, to: Stage.INTERVIEW, daysAgo: 7 },
      ],
    },
    {
      company: 'Razorpay',
      role: 'SDE-2 Backend',
      location: 'Bengaluru',
      salaryRange: '28-35 LPA',
      stage: Stage.OA,
      appliedDaysAgo: 10,
      transitions: [
        { from: null, to: Stage.APPLIED, daysAgo: 10 },
        { from: Stage.APPLIED, to: Stage.OA, daysAgo: 6 },
      ],
    },
    {
      company: 'Vercel',
      role: 'Software Engineer',
      location: 'Remote',
      salaryRange: '$140k-$165k',
      stage: Stage.REJECTED,
      appliedDaysAgo: 14,
      transitions: [
        { from: null, to: Stage.APPLIED, daysAgo: 14 },
        { from: Stage.APPLIED, to: Stage.REJECTED, daysAgo: 9 },
      ],
    },
    {
      company: 'Postman',
      role: 'Platform Engineer',
      location: 'Bengaluru',
      salaryRange: '30-38 LPA',
      stage: Stage.APPLIED,
      appliedDaysAgo: 3,
      transitions: [{ from: null, to: Stage.APPLIED, daysAgo: 3 }],
    },
  ];

  for (const item of sampleApps) {
    const company = await prisma.company.upsert({
      where: { userId_name: { userId: user.id, name: item.company } },
      update: {},
      create: { userId: user.id, name: item.company, location: item.location },
    });

    const app = await prisma.application.create({
      data: {
        userId: user.id,
        companyId: company.id,
        role: item.role,
        location: item.location,
        salaryRange: item.salaryRange,
        stage: item.stage,
        appliedAt: daysAgo(item.appliedDaysAgo),
      },
    });

    for (const t of item.transitions) {
      await prisma.stageHistory.create({
        data: {
          applicationId: app.id,
          fromStage: t.from,
          toStage: t.to,
          changedAt: daysAgo(t.daysAgo),
          reason: t.from ? `Moved to ${t.to}` : 'Initial application created',
        },
      });
    }
  }

  console.log('Seeded demo user: demo@jobtracker.dev / secret123 (5 applications)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
