import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import Home from "@/pages/Home";
import AgentDashboard from "@/pages/AgentDashboard";
import LaboratoryDashboard from "@/pages/LaboratoryDashboard";
import SupervisorDashboard from "@/pages/SupervisorDashboard";
import TestLogin from "@/pages/TestLogin";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/agent"} component={AgentDashboard} />
      <Route path={"/laboratory"} component={LaboratoryDashboard} />
      <Route path={"/supervisor"} component={SupervisorDashboard} />
      <Route path={"/test-login"} component={TestLogin} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
