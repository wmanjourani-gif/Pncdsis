import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { useState } from "react";
import { toast } from "sonner";

export default function LaboratoryDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("pending");

  // Form state
  const [resultForm, setResultForm] = useState({
    sampleId: 0,
    aegyptiEggs: 0,
    aegyptiLarvae: 0,
    aegyptiPupae: 0,
    albopictusEggs: 0,
    albopictusLarvae: 0,
    albopictusPupae: 0,
    otherSpecies: "",
    analysisDate: new Date().toISOString().split("T")[0],
  });

  // Queries
  const { data: pendingCollections, isLoading: pendingLoading } =
    trpc.laboratory.getPendingCollections.useQuery();

  const { data: pendingSamples } = trpc.laboratory.getPendingSamples.useQuery();

  const { data: results, isLoading: resultsLoading } = trpc.laboratory.getResults.useQuery({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    endDate: new Date(),
  });

  // Mutations
  const createResultMutation = trpc.laboratory.createResult.useMutation({
    onSuccess: () => {
      toast.success("Resultado registrado com sucesso!");
      setResultForm({
        sampleId: 0,
        aegyptiEggs: 0,
        aegyptiLarvae: 0,
        aegyptiPupae: 0,
        albopictusEggs: 0,
        albopictusLarvae: 0,
        albopictusPupae: 0,
        otherSpecies: "",
        analysisDate: new Date().toISOString().split("T")[0],
      });
    },
    onError: (error) => {
      toast.error(`Erro: ${error.message}`);
    },
  });

  const handleResultSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (resultForm.sampleId === 0) {
      toast.error("Selecione uma amostra");
      return;
    }
    createResultMutation.mutate({
      sampleId: resultForm.sampleId,
      aegyptiEggs: resultForm.aegyptiEggs,
      aegyptiLarvae: resultForm.aegyptiLarvae,
      aegyptiPupae: resultForm.aegyptiPupae,
      albopictusEggs: resultForm.albopictusEggs,
      albopictusLarvae: resultForm.albopictusLarvae,
      albopictusPupae: resultForm.albopictusPupae,
      otherSpecies: resultForm.otherSpecies,
      analysisDate: new Date(resultForm.analysisDate),
    });
  };

  const totalAegypti =
    (results?.reduce(
      (sum, r) => sum + ((r.aegyptiEggs ?? 0) + (r.aegyptiLarvae ?? 0) + (r.aegyptiPupae ?? 0)),
      0
    ) || 0);

  const totalAlbopictus =
    (results?.reduce(
      (sum, r) =>
        sum + ((r.albopictusEggs ?? 0) + (r.albopictusLarvae ?? 0) + (r.albopictusPupae ?? 0)),
      0
    ) || 0);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard do Laboratório</h1>
          <p className="text-muted-foreground mt-1">
            Bem-vindo, {user?.name}. Analise as amostras coletadas pelos agentes.
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Amostras Pendentes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">{pendingSamples?.length || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Aedes aegypti
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">{totalAegypti}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Aedes albopictus
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">{totalAlbopictus}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Análises Realizadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">{results?.length || 0}</div>
            </CardContent>
          </Card>
        </div>

        {/* Forms and Results */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="pending">Amostras Pendentes</TabsTrigger>
            <TabsTrigger value="analysis">Análise de Amostra</TabsTrigger>
            <TabsTrigger value="results">Resultados</TabsTrigger>
          </TabsList>

          {/* Pending Samples Tab */}
          <TabsContent value="pending" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Amostras Aguardando Análise</CardTitle>
                <CardDescription>Amostras coletadas pelos agentes</CardDescription>
              </CardHeader>
              <CardContent>
                {pendingLoading ? (
                  <p className="text-muted-foreground">Carregando...</p>
                ) : pendingSamples && pendingSamples.length > 0 ? (
                  <div className="space-y-3">
                    {pendingSamples.map((sample) => (
                      <div
                        key={sample.id}
                        className="border border-border rounded-lg p-4 hover:bg-muted/50 cursor-pointer"
                        onClick={() =>
                          setResultForm({
                            ...resultForm,
                            sampleId: sample.id,
                          })
                        }
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-foreground">Amostra #{sample.id}</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Depósito: {sample.depositId} | Coletada em:{" "}
                              {new Date(sample.collectionDate).toLocaleDateString("pt-BR")}
                            </p>
                          </div>
                          <span className="inline-flex items-center rounded-full bg-yellow-100 px-3 py-1 text-xs font-medium text-yellow-800">
                            Pendente
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    Nenhuma amostra pendente no momento
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analysis Tab */}
          <TabsContent value="analysis" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Registrar Análise de Amostra</CardTitle>
                <CardDescription>
                  Preencha os dados da análise da amostra selecionada
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleResultSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="sampleId">Amostra Selecionada</Label>
                    <div className="p-3 border border-border rounded-md bg-muted/50">
                      <p className="font-medium text-foreground">
                        {resultForm.sampleId === 0
                          ? "Selecione uma amostra na aba anterior"
                          : `Amostra #${resultForm.sampleId}`}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-border pt-4">
                    <h3 className="font-semibold text-foreground mb-4">Aedes aegypti</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="aegyptiEggs">Ovos</Label>
                        <Input
                          id="aegyptiEggs"
                          type="number"
                          min="0"
                          value={resultForm.aegyptiEggs}
                          onChange={(e) =>
                            setResultForm({
                              ...resultForm,
                              aegyptiEggs: parseInt(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="aegyptiLarvae">Larvas</Label>
                        <Input
                          id="aegyptiLarvae"
                          type="number"
                          min="0"
                          value={resultForm.aegyptiLarvae}
                          onChange={(e) =>
                            setResultForm({
                              ...resultForm,
                              aegyptiLarvae: parseInt(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="aegyptiPupae">Pupas</Label>
                        <Input
                          id="aegyptiPupae"
                          type="number"
                          min="0"
                          value={resultForm.aegyptiPupae}
                          onChange={(e) =>
                            setResultForm({
                              ...resultForm,
                              aegyptiPupae: parseInt(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-border pt-4">
                    <h3 className="font-semibold text-foreground mb-4">Aedes albopictus</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="albopictusEggs">Ovos</Label>
                        <Input
                          id="albopictusEggs"
                          type="number"
                          min="0"
                          value={resultForm.albopictusEggs}
                          onChange={(e) =>
                            setResultForm({
                              ...resultForm,
                              albopictusEggs: parseInt(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="albopictusLarvae">Larvas</Label>
                        <Input
                          id="albopictusLarvae"
                          type="number"
                          min="0"
                          value={resultForm.albopictusLarvae}
                          onChange={(e) =>
                            setResultForm({
                              ...resultForm,
                              albopictusLarvae: parseInt(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="albopictusPupae">Pupas</Label>
                        <Input
                          id="albopictusPupae"
                          type="number"
                          min="0"
                          value={resultForm.albopictusPupae}
                          onChange={(e) =>
                            setResultForm({
                              ...resultForm,
                              albopictusPupae: parseInt(e.target.value) || 0,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-border pt-4">
                    <div>
                      <Label htmlFor="otherSpecies">Outras Espécies</Label>
                      <Input
                        id="otherSpecies"
                        type="text"
                        value={resultForm.otherSpecies}
                        onChange={(e) =>
                          setResultForm({ ...resultForm, otherSpecies: e.target.value })
                        }
                        placeholder="Descreva outras espécies encontradas..."
                      />
                    </div>
                    <div className="mt-4">
                      <Label htmlFor="analysisDate">Data da Análise</Label>
                      <Input
                        id="analysisDate"
                        type="date"
                        value={resultForm.analysisDate}
                        onChange={(e) =>
                          setResultForm({ ...resultForm, analysisDate: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createResultMutation.isPending || resultForm.sampleId === 0}
                  >
                    {createResultMutation.isPending ? "Salvando..." : "Registrar Análise"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Results Tab */}
          <TabsContent value="results" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Resultados de Análises</CardTitle>
                <CardDescription>Análises realizadas neste mês</CardDescription>
              </CardHeader>
              <CardContent>
                {resultsLoading ? (
                  <p className="text-muted-foreground">Carregando...</p>
                ) : results && results.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-2 px-2 font-semibold">Amostra</th>
                          <th className="text-left py-2 px-2 font-semibold">Aegypti</th>
                          <th className="text-left py-2 px-2 font-semibold">Albopictus</th>
                          <th className="text-left py-2 px-2 font-semibold">Data</th>
                        </tr>
                      </thead>
                      <tbody>
                        {results.map((result) => (
                          <tr key={result.id} className="border-b border-border hover:bg-muted/50">
                            <td className="py-2 px-2"># {result.sampleId}</td>
                            <td className="py-2 px-2">
                              O:{result.aegyptiEggs ?? 0} L:{result.aegyptiLarvae ?? 0} P:
                              {result.aegyptiPupae ?? 0}
                            </td>
                            <td className="py-2 px-2">
                              O:{result.albopictusEggs ?? 0} L:{result.albopictusLarvae ?? 0} P:
                              {result.albopictusPupae ?? 0}
                            </td>
                            <td className="py-2 px-2">
                              {new Date(result.analysisDate).toLocaleDateString("pt-BR")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted-foreground text-center py-8">
                    Nenhum resultado registrado neste período
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
