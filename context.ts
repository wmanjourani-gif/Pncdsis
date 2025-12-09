import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

const TEST_USERS: Record<string, User> = {
  'test-Z1Wxz7XYj2hI': { id: 1, openId: 'test-Z1Wxz7XYj2hI', name: 'João Silva', email: 'joao.silva@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-mnETPCxWNXY7': { id: 2, openId: 'test-mnETPCxWNXY7', name: 'Maria Santos', email: 'maria.santos@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-OEh4r89lvSfc': { id: 3, openId: 'test-OEh4r89lvSfc', name: 'Carlos Oliveira', email: 'carlos.oliveira@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-Nrs4QhicuU-T': { id: 4, openId: 'test-Nrs4QhicuU-T', name: 'Ana Costa', email: 'ana.costa@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-oqFkDOTh3NEU': { id: 5, openId: 'test-oqFkDOTh3NEU', name: 'Pedro Ferreira', email: 'pedro.ferreira@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-UcWELQVS_4wy': { id: 6, openId: 'test-UcWELQVS_4wy', name: 'Lucia Martins', email: 'lucia.martins@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-DV-x1P6i7Dti': { id: 7, openId: 'test-DV-x1P6i7Dti', name: 'Roberto Gomes', email: 'roberto.gomes@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-dBk_Bz-bHVSy': { id: 8, openId: 'test-dBk_Bz-bHVSy', name: 'Fernanda Rocha', email: 'fernanda.rocha@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-ETfQ1HHJ1c0G': { id: 9, openId: 'test-ETfQ1HHJ1c0G', name: 'Dr. Paulo', email: 'paulo.lab@endemias.gov.br', role: 'user', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
  'test-IW4nhJgBOQQ5': { id: 10, openId: 'test-IW4nhJgBOQQ5', name: 'Supervisor Geral', email: 'supervisor@endemias.gov.br', role: 'admin', loginMethod: 'test', createdAt: new Date(), updatedAt: new Date(), lastSignedIn: new Date() },
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Check for test user in cookies
    const cookies = opts.req.headers.cookie || '';
    const cookieObj = cookies.split(';').reduce((acc, cookie) => {
      const [key, value] = cookie.trim().split('=');
      if (key && value) {
        acc[key] = decodeURIComponent(value);
      }
      return acc;
    }, {} as Record<string, string>);

    const testUserId = cookieObj['testUser'];
    if (testUserId && TEST_USERS[testUserId]) {
      user = TEST_USERS[testUserId];
    }
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
