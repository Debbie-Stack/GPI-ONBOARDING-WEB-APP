import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes/AppRoutes'
import { DemoDataProvider } from './context/DemoDataProvider'
import { ThemeProvider } from './context/ThemeContext.jsx'
import './App.css'

export default function App() {
  return (
    <ThemeProvider>
      <DemoDataProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </DemoDataProvider>
    </ThemeProvider>
  )
}
