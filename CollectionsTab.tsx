import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";

export function CollectionsTab() {
  const { user } = useAuth();
  const [collectionForm, setCollectionForm] = useState({
    // Dados da coleta
    collectionNumber: "", // Digitado pelo agente
    municipality: "",
    locality: "",
    address: "",
    propertyType: "",
    
    // Tipo de depósito
    depositType: "", // A1, A2, B, C, D1, D2, E
    
    // Dados da coleta PNCD
    collectionDate: new Date().toISOString().split("T")[0],
    larvaCount: 0,
    pupaCount: 0,
    eggCount: 0,
    
    // Espécie encontrada
    speciesAegypti: false,
    speciesAlbopictus: false,
    speciesOther: false,
    otherSpeciesName: "",
    
    // Observações
    notes: "",
  });

  const resetCollectionForm = () => {
    setCollectionForm({
      collectionNumber: "",
      municipality: "",
      locality: "",
      address: "",
      propertyType: "",
      depositType: "",
      collectionDate: new Date().toISOString().split("T")[0],
      larvaCount: 0,
      pupaCount: 0,
      eggCount: 0,
      speciesAegypti: false,
      speciesAlbopictus: false,
      speciesOther: false,
      otherSpeciesName: "",
      notes: "",
    });
  };

  // Mutations
  const createCollectionMutation = trpc.agent.createCollection.useMutation({
    onSuccess: () => {
      toast.success("Coleta registrada com sucesso!");
      resetCollectionForm();
    },
    onError: (error) => {
      toast.error(`Erro: ${error.message}`);
    },
  });

  const handleCollectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!collectionForm.collectionNumber) {
      toast.error("Digite o número da coleta");
      return;
    }

    if (!collectionForm.depositType) {
      toast.error("Selecione o tipo de depósito");
      return;
    }

    if (!collectionForm.municipality || !collectionForm.address) {
      toast.error("Preencha município e endereço");
      return;
    }

    createCollectionMutation.mutate({
      depositId: 0,
      collectionDate: new Date(collectionForm.collectionDate),
      municipality: collectionForm.municipality,
      neighborhood: collectionForm.locality,
      street: collectionForm.address,
      houseNumber: "",
      depositType: collectionForm.depositType,
      depositCode: collectionForm.depositType, // Usa apenas o tipo como código
      larvaCount: collectionForm.larvaCount || 0,
      pupaCount: collectionForm.pupaCount || 0,
      notes: collectionForm.notes,
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Coleta de Amostra (PNCD)</CardTitle>
          <CardDescription>
            Registre coleta de amostra conforme nomenclatura PNCD
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCollectionSubmit} className="space-y-6">
            {/* Seção 1: Número da Coleta e Data */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-base mb-4 text-accent">1. Identificação da Coleta</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="collectionNumber">Número da Coleta *</Label>
                  <Input
                    id="collectionNumber"
                    placeholder="Digite o número da coleta"
                    value={collectionForm.collectionNumber}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        collectionNumber: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="collectionDate">Data da Coleta *</Label>
                  <Input
                    id="collectionDate"
                    type="date"
                    value={collectionForm.collectionDate}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        collectionDate: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
              </div>
            </div>

            {/* Seção 2: Localização */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-base mb-4 text-accent">2. Localização</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="municipality">Município *</Label>
                  <Input
                    id="municipality"
                    placeholder="Nome do município"
                    value={collectionForm.municipality}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        municipality: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="locality">Localidade/Bairro</Label>
                  <Input
                    id="locality"
                    placeholder="Bairro ou localidade"
                    value={collectionForm.locality}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        locality: e.target.value,
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <Label htmlFor="address">Endereço Completo *</Label>
                  <Input
                    id="address"
                    placeholder="Rua, número, complemento"
                    value={collectionForm.address}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        address: e.target.value,
                      }))
                    }
                    required
                  />
                </div>
              </div>
            </div>

            {/* Seção 3: Tipo de Depósito (PNCD) */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-base mb-4 text-accent">3. Tipo de Depósito (PNCD)</h3>
              <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                <Label htmlFor="depositType">Tipo de Depósito *</Label>
                <Select value={collectionForm.depositType} onValueChange={(value) =>
                  setCollectionForm(prev => ({ ...prev, depositType: value }))
                }>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A1">A1 - Pneu</SelectItem>
                    <SelectItem value="A2">A2 - Lata/Tambor</SelectItem>
                    <SelectItem value="B">B - Vaso de Planta</SelectItem>
                    <SelectItem value="C">C - Caixa d'água</SelectItem>
                    <SelectItem value="D1">D1 - Poço/Cisterna</SelectItem>
                    <SelectItem value="D2">D2 - Fonte/Bebedouro</SelectItem>
                    <SelectItem value="E">E - Outro</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Seção 4: Contagem de Formas */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-base mb-4 text-accent">4. Contagem de Formas Imaturas</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="larvaCount">Larvas</Label>
                  <Input
                    id="larvaCount"
                    type="number"
                    min="0"
                    value={collectionForm.larvaCount}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        larvaCount: parseInt(e.target.value) || 0,
                      }))
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="pupaCount">Pupas</Label>
                  <Input
                    id="pupaCount"
                    type="number"
                    min="0"
                    value={collectionForm.pupaCount}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        pupaCount: parseInt(e.target.value) || 0,
                      }))
                    }
                  />
                </div>
                <div>
                  <Label htmlFor="eggCount">Ovos</Label>
                  <Input
                    id="eggCount"
                    type="number"
                    min="0"
                    value={collectionForm.eggCount}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        eggCount: parseInt(e.target.value) || 0,
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            {/* Seção 5: Espécies Encontradas */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-base mb-4 text-accent">5. Espécies Encontradas</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="aegypti"
                    checked={collectionForm.speciesAegypti}
                    onCheckedChange={(checked) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        speciesAegypti: checked as boolean,
                      }))
                    }
                  />
                  <Label htmlFor="aegypti">Aedes aegypti</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="albopictus"
                    checked={collectionForm.speciesAlbopictus}
                    onCheckedChange={(checked) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        speciesAlbopictus: checked as boolean,
                      }))
                    }
                  />
                  <Label htmlFor="albopictus">Aedes albopictus</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="other"
                    checked={collectionForm.speciesOther}
                    onCheckedChange={(checked) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        speciesOther: checked as boolean,
                      }))
                    }
                  />
                  <Label htmlFor="other">Outra espécie</Label>
                </div>
                {collectionForm.speciesOther && (
                  <Input
                    placeholder="Nome da espécie"
                    value={collectionForm.otherSpeciesName}
                    onChange={(e) =>
                      setCollectionForm(prev => ({
                        ...prev,
                        otherSpeciesName: e.target.value,
                      }))
                    }
                  />
                )}
              </div>
            </div>

            {/* Seção 6: Observações */}
            <div className="border-t pt-4">
              <h3 className="font-semibold text-base mb-4 text-accent">6. Observações</h3>
              <textarea
                className="w-full p-2 border rounded-md"
                rows={3}
                placeholder="Observações adicionais sobre a coleta..."
                value={collectionForm.notes}
                onChange={(e) =>
                  setCollectionForm(prev => ({
                    ...prev,
                    notes: e.target.value,
                  }))
                }
              />
            </div>

            <Button type="submit" className="w-full" disabled={createCollectionMutation.isPending}>
              {createCollectionMutation.isPending ? "Registrando Coleta..." : "Registrar Coleta"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
