import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Route, Routes } from 'react-router-dom'
import './styles.css'
import Landing from './pages/Landing.tsx'
import NewRoom from './pages/NewRoom.tsx'
import Join from './pages/Join.tsx'
import Lobby from './pages/Lobby.tsx'
import Survey from './pages/Survey.tsx'
import MyResult from './pages/MyResult.tsx'
import RoomResult from './pages/RoomResult.tsx'
import PublicResult from './pages/PublicResult.tsx'
import Show from './pages/Show.tsx'
import Privacy from './pages/Privacy.tsx'
import KeyImport from './pages/KeyImport.tsx'
import Check from './pages/Check.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/new" element={<NewRoom />} />
        <Route path="/j/:code" element={<Join />} />
        <Route path="/r/:code" element={<Lobby />} />
        <Route path="/r/:code/survey" element={<Survey />} />
        <Route path="/r/:code/me" element={<MyResult />} />
        <Route path="/r/:code/room" element={<RoomResult />} />
        <Route path="/r/:code/p/:memberId" element={<PublicResult />} />
        <Route path="/r/:code/show" element={<Show />} />
        <Route path="/r/:code/k/:key" element={<KeyImport />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/check" element={<Check />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    </HashRouter>
  </StrictMode>,
)
