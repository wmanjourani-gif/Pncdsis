import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { trpc } from '@/lib/trpc';

const TEST_USERS = [
  { openId: 'test-Z1Wxz7XYj2hI', name: 'João Silva - Agente', role: 'user' },
  { openId: 'test-mnETPCxWNXY7', name: 'Maria Santos - Agente', role: 'user' },
  { openId: 'test-OEh4r89lvSfc', name: 'Carlos Oliveira - Agente', role: 'user' },
  { openId: 'test-Nrs4QhicuU-T', name: 'Ana Costa - Agente', role: 'user' },
  { openId: 'test-oqFkDOTh3NEU', name: 'Pedro Ferreira - Agente', role: 'user' },
  { openId: 'test-UcWELQVS_4wy', name: 'Lucia Martins - Agente', role: 'user' },
  { openId: 'test-DV-x1P6i7Dti', name: 'Roberto Gomes - Agente', role: 'user' },
  { openId: 'test-dBk_Bz-bHVSy', name: 'Fernanda Rocha - Agente', role: 'user' },
  { openId: 'test-ETfQ1HHJ1c0G', name: 'Dr. Paulo Laboratorista', role: 'user' },
  { openId: 'test-IW4nhJgBOQQ5', name: 'Supervisor Geral', role: 'admin' },
];

export default function TestLogin() {
  const [selectedUser, setSelectedUser] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const utils = trpc.useUtils();

  const handleLogin = async () => {
    if (!selectedUser || loading) return;

    setLoading(true);
    
    // Clear any existing auth cache
    localStorage.removeItem('manus-runtime-user-info');
    utils.auth.me.setData(undefined, null);
    await utils.auth.me.invalidate();
    
    // Set cookie with test user
    document.cookie = `testUser=${selectedUser}; path=/; max-age=86400`;
    
    // Redirect to home with delay to allow cache update
    setTimeout(() => {
      window.location.href = '/';
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Login de Teste</CardTitle>
          <CardDescription>
            Selecione um usuário de teste para acessar o sistema
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Usuário de Teste</label>
            <Select value={selectedUser} onValueChange={setSelectedUser} disabled={loading}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione um usuário..." />
              </SelectTrigger>
              <SelectContent>
                {TEST_USERS.map((user) => (
                  <SelectItem key={user.openId} value={user.openId}>
                    {user.name} {user.role === 'admin' ? '👑' : '👨‍🌾'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button 
            onClick={() => handleLogin()} 
            disabled={!selectedUser || loading}
            className="w-full"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </Button>

          <div className="pt-4 border-t text-xs text-gray-500 space-y-1">
            <p>⚠️ <strong>Modo de Teste:</strong> Este é um login simulado para testes.</p>
            <p>Usuários reais devem usar a autenticação OAuth normal.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
