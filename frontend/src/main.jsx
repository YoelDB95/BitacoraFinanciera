import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import ErrorBoundary from './components/ui/ErrorBoundary.jsx'
import { ErrorLogProvider } from './context/ErrorLogProvider.jsx'
import { TransactionsProvider } from './context/TransactionsProvider.jsx'
import { AuthProvider } from './context/AuthProvider.jsx'
import './index.css'
import './styles/layout.css'
import './styles/components.css'
import './styles/modal.css'
import './styles/errors.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <ErrorLogProvider>
        <BrowserRouter>
          <AuthProvider>
            <TransactionsProvider>
              <App />
            </TransactionsProvider>
          </AuthProvider>
        </BrowserRouter>
      </ErrorLogProvider>
    </ErrorBoundary>
  </StrictMode>,
)
