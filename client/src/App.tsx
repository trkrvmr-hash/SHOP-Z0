import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import RecipientDashboard from "@/pages/recipient-dashboard";
import PatronDashboard from "@/pages/patron-dashboard";
import PartnerDashboard from "@/pages/partner-dashboard";
import DateBuilder from "@/pages/date-builder";
import AdminPanel from "@/pages/admin-panel";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/organize" component={Home} />
      <Route path="/wishlist" component={Home} />
      <Route path="/recipient" component={RecipientDashboard} />
      <Route path="/patron" component={PatronDashboard} />
      <Route path="/date-builder/:id" component={DateBuilder} />
      <Route path="/admin" component={AdminPanel} />
      <Route path="/partner" component={PartnerDashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="aethel-theme">
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
