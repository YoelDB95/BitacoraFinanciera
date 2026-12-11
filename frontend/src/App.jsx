import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import ProtectedRoute from './components/auth/ProtectedRoute.jsx'

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'))
const Transactions = lazy(() => import('./pages/Transactions.jsx'))
const Resumen = lazy(() => import('./pages/Resumen.jsx'))
const Empresa = lazy(() => import('./pages/Empresa.jsx'))
const Rutas = lazy(() => import('./pages/Rutas.jsx'))
const Facturacion = lazy(() => import('./pages/Facturacion.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const Register = lazy(() => import('./pages/Register.jsx'))

export default function App() {
  return (
    <Suspense fallback={<p role="status">Cargando apartado…</p>}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="trabajo">
            <Route index element={<Navigate to="/trabajo/resumen" replace />} />
            <Route path="resumen" element={<Resumen />} />
            <Route path="empresa" element={<Empresa />} />
            <Route path="facturacion" element={<Facturacion />} />
          </Route>
          <Route path="transacciones" element={<Transactions />} />
          <Route path="rutas" element={<Rutas />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  )
}