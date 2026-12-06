import { useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import RequireOnboarded from './components/RequireOnboarded'
import Home from './pages/Home'
import Subjects from './pages/Subjects'
import Onboarding from './pages/Onboarding'
import { enableRipple } from './lib/ripple'

export default function App() {
  useEffect(() => enableRipple(), [])

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route
          path="/subjects"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Subjects />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/welcome"
          element={
            <RequireAuth>
              <Onboarding />
            </RequireAuth>
          }
        />
      </Route>
    </Routes>
  )
}