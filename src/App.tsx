import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import RequireOnboarded from './components/RequireOnboarded'
import Landing from './Landing'
import Contact from './pages/Contact'
import Home from './pages/Home'
import Subjects from './pages/Subjects'
import Onboarding from './pages/Onboarding'
import Dashboard from './pages/Dashboard'
import Section from './pages/Section'
import SubjectPage from './pages/SubjectPage'
import AnnaRegulations from './pages/AnnaRegulations'
import AnnaDepartments from './pages/AnnaDepartments'
import AnnaRules from './pages/AnnaRules'
import AnnaCommon from './pages/AnnaCommon'
import AnnaProgramme from './pages/AnnaProgramme'
import AnnaSubject from './pages/AnnaSubject'
import BduProgrammes from './pages/BduProgrammes'
import BduProgramme from './pages/BduProgramme'
import BduSubject from './pages/BduSubject'
import BduAllied from './pages/BduAllied'
import BduRules from './pages/BduRules'
import FolderPage from './pages/FolderPage'
import Search from './pages/Search'
import Tools from './pages/Tools'
import Mcq from './pages/Mcq'
import English from './pages/English'
import Important from './pages/Important'
import Scan from './pages/Scan'
import Privacy from './pages/Privacy'
import Account from './pages/Account'
import Revise from './pages/Revise'
import SemesterFolder from './pages/SemesterFolder'
import { enableRipple } from './lib/ripple'
import PlanSettings from './pages/PlanSettings'
import Writing from './pages/Writing'
import Chat from './pages/Chat'
import Analyser from './pages/Analyser'
import Groups from './pages/Groups'
import GroupPage from './pages/GroupPage'
import Weekly from './pages/Weekly'
import Vault from './pages/Vault'
import Typing from './pages/Typing'
import Coding from './pages/Coding'
import Admin from './pages/Admin'
import LabRecord from './pages/LabRecord'
import Offline from './pages/Offline'
import Placement from './pages/Placement'
import { hasOffline } from './lib/offline'

/* loaded only when a student opens the login pages, so the 3D background stays out of the main bundle */
const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'))

export default function App() {
  useEffect(() => enableRipple(), [])

  /* Opened without internet: go straight to the notes kept on this device, because the other pages need the server. */
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!navigator.onLine && hasOffline() && pathname !== '/offline') navigate('/offline', { replace: true })
    // only when the app is first opened
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/contact" element={<Contact />} />
      <Route
        path="/login"
        element={
          <Suspense fallback={<div className="min-h-dvh" style={{ background: '#160F17' }} />}>
            <Login />
          </Suspense>
        }
      />
      <Route
        path="/signup"
        element={
          <Suspense fallback={<div className="min-h-dvh" style={{ background: '#160F17' }} />}>
            <Signup />
          </Suspense>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <Suspense fallback={<div className="min-h-dvh" style={{ background: '#160F17' }} />}>
            <ForgotPassword />
          </Suspense>
        }
      />
      <Route element={<Layout />}>
        <Route path="/home" element={<Home />} />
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
          path="/weekly"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Weekly />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/dashboard"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Dashboard />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/section/:id"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Section />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/subject/:cls/:subject"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <SubjectPage />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/search"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Search />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/english"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <English />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/important"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Important />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/mcq"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Mcq />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/tools"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Tools />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/scan"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Scan />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/plan-settings"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <PlanSettings />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/account"
          element={
            <RequireAuth>
              <Account />
            </RequireAuth>
          }
        />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/offline" element={<Offline />} />
        <Route
          path="/placement"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Placement />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/lab-record/:section/:prog/:sem"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <LabRecord />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/revise"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Revise />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/folder/:section/:prog/:kind/:sem"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <SemesterFolder />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/subjects/:id"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <FolderPage />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/anna"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <AnnaRegulations />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/anna/r2025"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <AnnaDepartments />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/anna/r2025/rules"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <AnnaRules />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/anna/r2025/common"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <AnnaCommon />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/anna/r2025/:prog"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <AnnaProgramme />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/anna/r2025/:prog/:sub"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <AnnaSubject />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/bdu"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <BduProgrammes />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/bdu/rules"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <BduRules />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/bdu/allied/:id"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <BduAllied />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/bdu/:prog"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <BduProgramme />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/bdu/:prog/:sub"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <BduSubject />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/writing"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Writing />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/analyser"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Analyser />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/groups"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Groups />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/groups/:id"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <GroupPage />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/chat"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Chat />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/vault"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Vault />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/typing"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Typing />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/coding"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Coding />
              </RequireOnboarded>
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <RequireOnboarded>
                <Admin />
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