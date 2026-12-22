import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './application/AuthContext'
import { PeriodProvider } from './application/PeriodProvider'
import { httpAuthGateway } from './infrastructure/httpAuthGateway'
import { AppLayout } from './presentation/layout/AppLayout'
import { RequireAuth } from './presentation/components/RequireAuth'
import { httpDashboardGateway } from './infrastructure/httpDashboardGateway'
import { DashboardPage } from './presentation/dashboard/DashboardPage'
import { httpCardGateway } from './infrastructure/httpCardGateway'
import { CardsPage } from './presentation/pages/CardsPage'
import { httpCategoryGateway } from './infrastructure/httpCategoryGateway'
import { CategoriesPage } from './presentation/categories/CategoriesPage'
import { httpTransactionGateway } from './infrastructure/httpTransactionGateway'
import { TransactionsPage } from './presentation/transactions/TransactionsPage'
import { httpBudgetGateway } from './infrastructure/httpBudgetGateway'
import { PlanningPage } from './presentation/planning/PlanningPage'
import { httpLoanGateway } from './infrastructure/httpLoanGateway'
import { LoanDetailPage } from './presentation/loans/LoanDetailPage'
import { LoansPage } from './presentation/loans/LoansPage'
import { httpGoalGateway } from './infrastructure/httpGoalGateway'
import { GoalsPage } from './presentation/goals/GoalsPage'
import { httpReportGateway } from './infrastructure/httpReportGateway'
import { ReportsPage } from './presentation/reports/ReportsPage'
import { ProfilePage } from './presentation/profile/ProfilePage'
import { CardDetailPage } from './presentation/cards/CardDetailPage'
import { AssistantPage } from './presentation/assistant/AssistantPage'
import { httpStatementGateway } from './infrastructure/httpStatementGateway'
import { httpAiGateway } from './infrastructure/httpAiGateway'
import { WealthPage } from './presentation/wealth/WealthPage'
import { httpWealthGateway } from './infrastructure/httpWealthGateway'
import { SavingsPage } from './presentation/insights/SavingsPage'
import { httpInsightsGateway } from './infrastructure/httpInsightsGateway'
import { RegisterPage } from './presentation/pages/RegisterPage'
import { LoginPage } from './presentation/pages/LoginPage'

export default function App() {
  return (
    <AuthProvider gateway={httpAuthGateway}>
      <PeriodProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<RegisterPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage gateway={httpDashboardGateway} />} />
              <Route path="/cartoes" element={<CardsPage gateway={httpCardGateway} />} />
              <Route path="/cartoes/:id" element={<CardDetailPage gateway={httpCardGateway} categoryGateway={httpCategoryGateway} />} />
              <Route path="/lancamentos" element={<TransactionsPage gateway={httpTransactionGateway} categoryGateway={httpCategoryGateway} cardGateway={httpCardGateway} budgetGateway={httpBudgetGateway} />} />
              <Route path="/planejamento" element={<PlanningPage gateway={httpBudgetGateway} categoryGateway={httpCategoryGateway} />} />
              <Route path="/emprestimos" element={<LoansPage gateway={httpLoanGateway} />} />
              <Route path="/emprestimos/:id" element={<LoanDetailPage gateway={httpLoanGateway} />} />
              <Route path="/objetivos" element={<GoalsPage gateway={httpGoalGateway} />} />
              <Route path="/relatorios" element={<ReportsPage gateway={httpReportGateway} categoryGateway={httpCategoryGateway} dashboardGateway={httpDashboardGateway} />} />
              <Route path="/assistente" element={<AssistantPage gateway={httpAiGateway} transactionGateway={httpTransactionGateway} categoryGateway={httpCategoryGateway} cardGateway={httpCardGateway} statementGateway={httpStatementGateway} />} />
              <Route path="/dicas" element={<SavingsPage gateway={httpInsightsGateway} />} />
              <Route path="/contas" element={<WealthPage gateway={httpWealthGateway} />} />
              <Route path="/perfil" element={<ProfilePage />} />
              <Route path="/categorias" element={<CategoriesPage gateway={httpCategoryGateway} />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
      </PeriodProvider>
    </AuthProvider>
  )
}
