import { PrismaClient } from '@prisma/client';
import { seedUsers } from './seed/users';
import { seedCompanies } from './seed/companies';
import { seedMission } from './seed/mission';
import { seedAgenda } from './seed/agenda';
import { seedContent } from './seed/content';
import { seedChat } from './seed/chat';
import { seedInteractions } from './seed/interactions';

/**
 * Semilla de datos del portal CITAC (especificación §10.3 + §11).
 *
 * Crea:
 * - 1 admin, 3 participantes AR, 3 participantes CN (propietarios de empresas)
 * - 5 empresas chinas con productos (StepFun, DJI, BYD Energy, China Telecom, Shanghai Data Exchange)
 * - 1 empresa argentina con producto (NovaRobotics Argentina), vinculada a la misión
 * - Misión "Misión Tecnológica a China 2026" (17/11–01/12, Shanghái → Pekín → Shenzhen) publicada
 * - Agenda completa de 15 días con actividades
 * - 3 directivas (cultural, comercial, legal) publicadas
 * - 2 anuncios
 * - 2 reuniones (1 programada, 1 completada con grabación)
 * - 2 canales de chat (general + StepFun) con 5 mensajes de ejemplo
 * - 3 interacciones de contacto
 *
 * El script es idempotente: puede ejecutarse varias veces.
 */
async function main() {
  const prisma = new PrismaClient();

  try {
    const users = await seedUsers(prisma);
    const companies = await seedCompanies(prisma, users);
    const mission = await seedMission(prisma, users, companies);
    await seedAgenda(prisma, mission.missionId, companies);
    await seedContent(prisma, users, mission);
    await seedChat(prisma, users, companies, mission);
    await seedInteractions(prisma, users, companies, mission);

    console.log('✅ Semilla completada:');
    console.log('   - 7 usuarios (1 admin, 3 AR, 3 CN)');
    console.log('   - 6 empresas con productos (5 CN + 1 AR)');
    console.log('   - 1 misión publicada con agenda de 15 días');
    console.log('   - 3 directivas, 2 anuncios, 2 reuniones');
    console.log('   - 2 canales de chat con 5 mensajes');
    console.log('   - 3 interacciones de contacto');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('❌ Error en la semilla:', err);
  process.exit(1);
});
