import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Layout from './components/Layout'
import RequireLogin from './components/RequireLogin'
import Dashboard from './components/Dashboard'
import ToastProvider from './components/ToastProvider'
import Login from './pages/Login'
import Requests from './pages/Requests'
import RequestDetails from './pages/RequestDetails'
import Clients from './pages/Clients'
import ClientForm from './pages/ClientForm'
import ClientDetails from './pages/ClientDetails'
import ClientWorkflow from './pages/ClientWorkflow'
import Approvals from './pages/Approvals'
import BusinessUnits from './pages/BusinessUnits'
import Policies, { NewPolicy } from './pages/Policies'
import Notifications from './pages/Notifications'
import { ChannelForm, InstantNotification, TemplateDetails, TemplateForm, TriggerForm } from './pages/NotificationForms'
import Reports from './pages/Reports'
import Users from './pages/Users'
import Roles from './pages/Roles'
import Audit from './pages/Audit'
import Help from './pages/Help'
import Manual from './pages/Manual'
import Settings from './pages/Settings'
import Passengers from './pages/Passengers'
import { ForgotPassword, SetPassword } from './pages/PasswordLinks'
import { CLIENT_TABS, HELP_TABS, REQUEST_TABS, SETTINGS_TABS, slug } from './lib/tabs'

function App() {
  const { pathname, state } = useLocation()
  const keepScroll = !!state?.keepScroll
  useEffect(() => { if (!keepScroll) window.scrollTo(0, 0) }, [pathname, keepScroll])

  return (
    <ToastProvider>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/auth/set-password" element={<SetPassword invite />} />
        <Route path="/auth/reset-password" element={<SetPassword invite={false} />} />
        <Route element={<RequireLogin />}>
        <Route element={<Layout />}>
          <Route path="/passengers" element={<Passengers />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/requests" element={<Requests />} />
          {REQUEST_TABS.slice(1).map((t) => <Route key={t} path={`/requests/${slug(t)}`} element={<Requests />} />)}
          <Route path="/requests/:id" element={<RequestDetails />} />
          <Route path="/clients" element={<Clients />} />
          {CLIENT_TABS.slice(1).map((t) => <Route key={t} path={`/clients/${slug(t)}`} element={<Clients />} />)}
          <Route path="/clients/new" element={<ClientForm />} />
          <Route path="/clients/units" element={<BusinessUnits />} />
          <Route path="/clients/approvals" element={<Approvals />} />
          <Route path="/clients/:id" element={<ClientDetails />} />
          <Route path="/clients/:id/edit" element={<ClientForm />} />
          <Route path="/clients/:id/workflow" element={<ClientWorkflow />} />
          <Route path="/policies" element={<Policies />} />
          <Route path="/policies/new" element={<NewPolicy />} />
          <Route path="/policies/upgrade" element={<Navigate to="/policies" replace />} />
          <Route path="/policies/:id/:view?/:reason?" element={<Policies />} />
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/notifications/instant/:step?" element={<InstantNotification />} />
          <Route path="/notifications/templates/new" element={<TemplateForm />} />
          <Route path="/notifications/templates/:id/:tab?" element={<TemplateDetails />} />
          <Route path="/notifications/templates/:id/edit" element={<TemplateForm />} />
          <Route path="/notifications/triggers/new" element={<TriggerForm />} />
          <Route path="/notifications/triggers/:id/edit" element={<TriggerForm />} />
          <Route path="/notifications/channels/:id/:tab?" element={<ChannelForm />} />
          <Route path="/notifications/:view" element={<Notifications />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reports/:tab" element={<Reports />} />
          <Route path="/users" element={<Users />} />
          <Route path="/users/roles" element={<Roles />} />
          <Route path="/audit/:tab?" element={<Audit />} />
          <Route path="/help" element={<Help />} />
          {HELP_TABS.slice(1).map((t) => <Route key={t} path={`/help/${slug(t)}`} element={<Help />} />)}
          <Route path="/manual/:topic?" element={<Manual />} />
          <Route path="/settings" element={<Settings />} />
          {SETTINGS_TABS.slice(1).map((t) => <Route key={t} path={`/settings/${slug(t)}`} element={<Settings />} />)}
        </Route>
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </ToastProvider>
  )
}

export default App
