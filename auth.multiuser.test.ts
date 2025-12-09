import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createCaller } from './routers';
import { createContext } from './_core/context';
import { CreateExpressContextOptions } from '@trpc/server/adapters/express';

// Mock request/response objects
const createMockContext = (cookies: string = '') => {
  const req = {
    headers: {
      cookie: cookies,
    },
  } as any;

  const res = {
    cookie: () => {},
    clearCookie: () => {},
  } as any;

  return { req, res };
};

describe('Multi-user Authentication Flow', () => {
  it('should allow user to login with different test users', async () => {
    // First user login (Supervisor)
    const supervisorContext = await createContext(
      createMockContext('testUser=test-IW4nhJgBOQQ5')
    );
    expect(supervisorContext.user).toBeDefined();
    expect(supervisorContext.user?.role).toBe('admin');
    expect(supervisorContext.user?.name).toBe('Supervisor Geral');

    // Second user login (Agent - João Silva)
    const agentContext = await createContext(
      createMockContext('testUser=test-Z1Wxz7XYj2hI')
    );
    expect(agentContext.user).toBeDefined();
    expect(agentContext.user?.role).toBe('user');
    expect(agentContext.user?.name).toBe('João Silva');
    expect(agentContext.user?.email).toBe('joao.silva@endemias.gov.br');

    // Third user login (Laboratory - Dr. Paulo)
    const labContext = await createContext(
      createMockContext('testUser=test-ETfQ1HHJ1c0G')
    );
    expect(labContext.user).toBeDefined();
    expect(labContext.user?.role).toBe('user');
    expect(labContext.user?.name).toBe('Dr. Paulo');
    expect(labContext.user?.email).toBe('paulo.lab@endemias.gov.br');
  });

  it('should handle logout correctly by clearing the testUser cookie', async () => {
    // Login with a user
    const context = await createContext(
      createMockContext('testUser=test-Z1Wxz7XYj2hI')
    );
    expect(context.user?.name).toBe('João Silva');

    // Logout by clearing the cookie
    const logoutContext = await createContext(createMockContext(''));
    expect(logoutContext.user).toBeNull();
  });

  it('should return different users for different cookies', async () => {
    const user1Context = await createContext(
      createMockContext('testUser=test-mnETPCxWNXY7')
    );
    const user2Context = await createContext(
      createMockContext('testUser=test-OEh4r89lvSfc')
    );

    expect(user1Context.user?.name).toBe('Maria Santos');
    expect(user2Context.user?.name).toBe('Carlos Oliveira');
    expect(user1Context.user?.id).not.toBe(user2Context.user?.id);
  });

  it('should handle invalid testUser cookie gracefully', async () => {
    const context = await createContext(
      createMockContext('testUser=invalid-user-id')
    );
    expect(context.user).toBeNull();
  });

  it('should preserve user data across multiple requests with same cookie', async () => {
    const cookies = 'testUser=test-Z1Wxz7XYj2hI';
    
    const context1 = await createContext(createMockContext(cookies));
    const context2 = await createContext(createMockContext(cookies));

    expect(context1.user?.id).toBe(context2.user?.id);
    expect(context1.user?.name).toBe(context2.user?.name);
    expect(context1.user?.email).toBe(context2.user?.email);
  });

  it('should correctly identify agent vs laboratory users by email', async () => {
    // Agent user
    const agentContext = await createContext(
      createMockContext('testUser=test-Z1Wxz7XYj2hI')
    );
    expect(agentContext.user?.email).toContain('endemias.gov.br');
    expect(agentContext.user?.email).not.toContain('lab');

    // Laboratory user
    const labContext = await createContext(
      createMockContext('testUser=test-ETfQ1HHJ1c0G')
    );
    expect(labContext.user?.email).toContain('lab');
  });
});
