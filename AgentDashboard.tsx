  const handleInspectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!inspectionForm.municipality || !inspectionForm.address) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }

    const totalDeposits = (inspectionForm.depositA1 || 0) + (inspectionForm.depositA2 || 0) + 
                         (inspectionForm.depositB || 0) + (inspectionForm.depositC || 0) + 
                         (inspectionForm.depositD1 || 0) + (inspectionForm.depositD2 || 0) + 
                         (inspectionForm.depositE || 0);

    createActivityMutation.mutate({
      activityDate: new Date(inspectionForm.activityDate),
      propertiesInspected: 1,
      depositsFound: totalDeposits,
      samplesCollected: inspectionForm.sampleCollected ? 1 : 0,
      treatmentsApplied: inspectionForm.treatmentApplied ? 1 : 0,
      notes: `Município: ${inspectionForm.municipality}, Endereço: ${inspectionForm.address}, Tipo: ${inspectionForm.propertyType}`,
    });
  };

  // Dados para gráficos
  const totalPropertiesInspected = activities?.reduce((sum, a) => sum + (a.propertiesInspected || 0), 0) || 0;
  const totalDepositsFound = activities?.reduce((sum, a) => sum + (a.depositsFound || 0), 0) || 0;
  const totalSamplesCollected = activities?.reduce((sum, a) => sum + (a.samplesCollected || 0), 0) || 0;
  const totalTreatmentsApplied = activities?.reduce((sum, a) => sum + (a.treatmentsApplied || 0), 0) || 0;

  // Dados para gráfico de produção diária
  const productionByDay = activities?.map(activity => ({
    date: new Date(activity.activityDate).toLocaleDateString("pt-BR"),
    properties: activity.propertiesInspected || 0,
    deposits: activity.depositsFound || 0,
  })) || [];

  // Dados para gráfico de distribuição
  const distributionData = [
    { name: "Propriedades", value: totalPropertiesInspected },
    { name: "Depósitos", value: totalDepositsFound },
    { name: "Amostras", value: totalSamplesCollected },
    { name: "Tratamentos", value: totalTreatmentsApplied },
  ];

  const COLORS = ["#3b82f6", "#60a5fa", "#93c5fd", "#dbeafe"];

  // Cálculo de meta (20 propriedades/dia)
  const diasTrabalhados = activities?.length || 0;
  const metaDiaria = 20;
  const metaTotal = diasTrabalhados * metaDiaria;
  const percentualMeta = metaTotal > 0 ? (totalPropertiesInspected / metaTotal) * 100 : 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Dashboard do Agente</h1>
          <p className="text-muted-foreground mt-1">
            Bem-vindo, {user?.name}. Registre suas inspeções de campo aqui.
          </p>
        </div>

        {/* Stats Cards com Meta */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Propriedades Inspecionadas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {totalPropertiesInspected}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Meta: {metaTotal} ({percentualMeta.toFixed(0)}%)
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Depósitos Encontrados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {totalDepositsFound}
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
                {totalSamplesCollected}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Tratamentos Aplicados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {totalTreatmentsApplied}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Dias Trabalhados
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-accent">
                {diasTrabalhados}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Forms and Activities */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="inspection">Inspeção (PNCD)</TabsTrigger>
            <TabsTrigger value="collections">Coletas</TabsTrigger>
            <TabsTrigger value="graphics">Gráficos</TabsTrigger>
            <TabsTrigger value="history">Histórico</TabsTrigger>
          </TabsList>

          {/* PNCD Inspection Form Tab */}
          <TabsContent value="inspection" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Registro Diário do Serviço Antivetorial (PNCD)</CardTitle>
                <CardDescription>
                  Preencha os dados de inspeção conforme o formulário PNCD