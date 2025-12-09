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
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

export default function SupervisorDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
      .toISOString()
      .split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
  });

  const [reportForm, setReportForm] = useState({
    reportDate: new Date().toISOString().split("T")[0],
    period: "weekly",
    totalPropertiesInspected: 0,
    totalDepositsFound: 0,
    totalSamplesCollected: 0,
    totalTreatmentsApplied: 0,
    aegyptiCount: 0,
    albopictusCount: 0,
    summary: "",
  });

  // Queries
  const { data: stats, isLoading: statsLoading } = trpc.supervisor.getDashboardStats.useQuery({
    startDate: new Date(dateRange.startDate),
    endDate: new Date(dateRange.endDate),
  });

  const { data: agents } = trpc.supervisor.getAgents.useQuery();

  const { data: reports } = trpc.supervisor.getReports.useQuery({
    startDate: new Date(dateRange.startDate),
    endDate: new Date(dateRange.endDate),
  });

  // Mutations
  const createReportMutation = trpc.supervisor.createReport.useMutation({
    onSuccess: () => {
      toast.success("Relatório criado com sucesso!");
      setReportForm({
        reportDate: new Date().toISOString().split("T")[0],
        period: "weekly",
        totalPropertiesInspected: 0,
        totalDepositsFound: 0,
        totalSamplesCollected: 0,
        totalTreatmentsApplied: 0,
        aegyptiCount: 0,
        albopictusCount: 0,
        summary: "",
      });
    },
    onError: (error) => {
      toast.error(`Erro: ${error.message}`);
    },
  });

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createReportMutation.mutate({
      reportDate: new Date(reportForm.reportDate),
      period: reportForm.period,
      totalPropertiesInspected: reportForm.totalPropertiesInspected,
      totalDepositsFound: reportForm.totalDepositsFound,
      totalSamplesCollected: reportForm.totalSamplesCollected,
      totalTreatmentsApplied: reportForm.totalTreatmentsApplied,
      aegyptiCount: reportForm.aegyptiCount,
      albopictusCount: reportForm.albopictusCount,
      summary: reportForm.summary,
    });
  };

  // Chart data
  const speciesData = [
    { name: "Aedes aegypti", value: stats?.totalAegypti || 0, fill: "#0066cc" },
    { name: "Aedes albopictus", value: stats?.totalAlbopictus || 0, fill: "#0099ff" },
  ];

  const activitiesData = [
    { name: "Propriedades", value: stats?.totalDeposits || 0 },
    { name: "Amostras", value: stats?.totalSamples || 0 },
  ];

  const COLORS = ["#0066cc", "#0099ff", "#00ccff", "#00dddd"];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard do Supervisor</h1>
          <p className="text-muted-foreground mt-1">
            Bem-vindo, {user?.name}. Acompanhe as atividades e gere relatórios.
          </p>
        </div>

        {/* Date Range Filter */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Filtrar por Período</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <div className="flex-1">
                <Label htmlFor="startDate" className="text-xs">
                  Data Inicial
                </Label>
                <Input
                  id="startDate"
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
                />
              </div>
              <div className="flex-1">
                <Label htmlFor="endDate" className="text-xs">
                  Data Final
                </Label>
                <Input
                  id="endDate"
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Depósitos Inspecionados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {statsLoading ? "-" : stats?.totalDeposits || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Amostras Coletadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {statsLoading ? "-" : stats?.totalSamples || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Aedes aegypti
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {statsLoading ? "-" : stats?.totalAegypti || 0}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Aedes albopictus
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {statsLoading ? "-" : stats?.totalAlbopictus || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Visão Geral</TabsTrigger>
            <TabsTrigger value="charts">Gráficos</TabsTrigger>
            <TabsTrigger value="reports">Relatórios</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Agentes Cadastrados</CardTitle>
                  <CardDescription>Total de agentes de endemias</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-accent mb-4">{agents?.length || 0}</div>
                  <div className="space-y-2">
                    {agents && agents.length > 0 ? (
                      agents.slice(0, 5).map((agent) => (
                        <div key={agent.id} className="flex items-center justify-between text-sm">
                          <span className="text-foreground">{agent.name}</span>
                          <span className="text-muted-foreground">{agent.email}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-sm">Nenhum agente cadastrado</p>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Resumo do Período</CardTitle>
                  <CardDescription>
                    {new Date(dateRange.startDate).toLocaleDateString("pt-BR")} até{" "}
                    {new Date(dateRange.endDate).toLocaleDateString("pt-BR")}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Depósitos:</span>
                      <span className="font-semibold text-foreground">
                        {stats?.totalDeposits || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Amostras:</span>
                      <span className="font-semibold text-foreground">
                        {stats?.totalSamples || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Aegypti:</span>
                      <span className="font-semibold text-foreground">
                        {stats?.totalAegypti || 0}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Albopictus:</span>
                      <span className="font-semibold text-foreground">
                        {stats?.totalAlbopictus || 0}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Charts Tab */}
          <TabsContent value="charts" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle>Distribuição de Espécies</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={speciesData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, value }) => `${name}: ${value}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {speciesData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Atividades Registradas</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={activitiesData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="value" fill="#0066cc" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Criar Novo Relatório</CardTitle>
                <CardDescription>Gere um relatório consolidado do período</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleReportSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="reportDate">Data do Relatório</Label>
                      <Input
                        id="reportDate"
                        type="date"
                        value={reportForm.reportDate}
                        onChange={(e) =>
                          setReportForm({ ...reportForm, reportDate: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="period">Período</Label>
                      <select
                        id="period"
                        className="w-full px-3 py-2 border border-border rounded-md text-sm"
                        value={reportForm.period}
                        onChange={(e) =>
                          setReportForm({ ...reportForm, period: e.target.value })
                        }
                      >
                        <option value="weekly">Semanal</option>
                        <option value="monthly">Mensal</option>
                        <option value="quarterly">Trimestral</option>
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="totalPropertiesInspected">Propriedades Inspecionadas</Label>
                      <Input
                        id="totalPropertiesInspected"
                        type="number"
                        min="0"
                        value={reportForm.totalPropertiesInspected}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            totalPropertiesInspected: parseInt(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="totalDepositsFound">Depósitos Encontrados</Label>
                      <Input
                        id="totalDepositsFound"
                        type="number"
                        min="0"
                        value={reportForm.totalDepositsFound}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            totalDepositsFound: parseInt(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="totalSamplesCollected">Amostras Coletadas</Label>
                      <Input
                        id="totalSamplesCollected"
                        type="number"
                        min="0"
                        value={reportForm.totalSamplesCollected}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            totalSamplesCollected: parseInt(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="totalTreatmentsApplied">Tratamentos Aplicados</Label>
                      <Input
                        id="totalTreatmentsApplied"
                        type="number"
                        min="0"
                        value={reportForm.totalTreatmentsApplied}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            totalTreatmentsApplied: parseInt(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="aegyptiCount">Aedes aegypti</Label>
                      <Input
                        id="aegyptiCount"
                        type="number"
                        min="0"
                        value={reportForm.aegyptiCount}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            aegyptiCount: parseInt(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="albopictusCount">Aedes albopictus</Label>
                      <Input
                        id="albopictusCount"
                        type="number"
                        min="0"
                        value={reportForm.albopictusCount}
                        onChange={(e) =>
                          setReportForm({
                            ...reportForm,
                            albopictusCount: parseInt(e.target.value) || 0,
                          })
                        }
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="summary">Resumo</Label>
                    <textarea
                      id="summary"
                      className="w-full px-3 py-2 border border-border rounded-md text-sm"
                      rows={4}
                      value={reportForm.summary}
                      onChange={(e) => setReportForm({ ...reportForm, summary: e.target.value })}
                      placeholder="Adicione observações sobre o período..."
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={createReportMutation.isPending}
                  >
                    {createReportMutation.isPending ? "Gerando..." : "Gerar Relatório"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Reports List */}
            {reports && reports.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Relatórios Gerados</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {reports.map((report) => (
                      <div key={report.id} className="border border-border rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-foreground">
                              Relatório {report.period} -{" "}
                              {new Date(report.reportDate).toLocaleDateString("pt-BR")}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Depósitos: {report.totalDepositsFound} | Amostras:{" "}
                              {report.totalSamplesCollected} | Aegypti: {report.aegyptiCount} |
                              Albopictus: {report.albopictusCount}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
