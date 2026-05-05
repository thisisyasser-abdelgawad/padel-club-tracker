import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import GroupsPage from './pages/GroupsPage'
import GroupPage from './pages/GroupPage'
import SessionPage from './pages/SessionPage'
import GlobalLeaderboard from './pages/GlobalLeaderboard'
import './index.css'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<GroupsPage />} />
          <Route path="/group/:id" element={<GroupPage />} />
          <Route path="/session/:id" element={<SessionPage />} />
          <Route path="/leaderboard" element={<GlobalLeaderboard />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
