import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './application/AuthContext'
import { httpAuthGateway } from './infrastructure/httpAuthGateway'
import { RequireAuth } from './presentation/components/RequireAuth'
import { HomePage } from './presentation/pages/HomePage'
import { RegisterPage } from './presentation/pages/RegisterPage'
import { LoginPage } from './presentation/pages/LoginPage'

export default function App() {
  return (
    <AuthProvider gateway={httpAuthGateway}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<RegisterPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/" element={<HomePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
