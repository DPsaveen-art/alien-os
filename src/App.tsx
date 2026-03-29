import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Cases from './pages/Cases'
import CaseCreate from './pages/CaseCreate'
import CaseDetail from './pages/CaseDetail'
import CaseEdit from './pages/CaseEdit'
import Claims from './pages/Claims'
import ClaimCreate from './pages/ClaimCreate'
import ClaimDetail from './pages/ClaimDetail'
import ClaimEdit from './pages/ClaimEdit'
import Sources from './pages/Sources'
import SourceCreate from './pages/SourceCreate'
import SourceDetail from './pages/SourceDetail'
import SourceEdit from './pages/SourceEdit'
import Evidence from './pages/Evidence'
import EvidenceCreate from './pages/EvidenceCreate'
import EvidenceDetail from './pages/EvidenceDetail'
import EvidenceEdit from './pages/EvidenceEdit'
import People from './pages/People'
import Notes from './pages/Notes'
import Compare from './pages/Compare'
import DataTools from './pages/DataTools'
import Search from './pages/Search'
import Import from './pages/Import'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="search" element={<Search />} />
          <Route path="import" element={<Import />} />
          <Route path="cases" element={<Cases />} />
          <Route path="cases/create" element={<CaseCreate />} />
          <Route path="cases/:id" element={<CaseDetail />} />
          <Route path="cases/:id/edit" element={<CaseEdit />} />
          <Route path="claims" element={<Claims />} />
          <Route path="claims/create" element={<ClaimCreate />} />
          <Route path="claims/:id" element={<ClaimDetail />} />
          <Route path="claims/:id/edit" element={<ClaimEdit />} />
          <Route path="sources" element={<Sources />} />
          <Route path="sources/create" element={<SourceCreate />} />
          <Route path="sources/:id" element={<SourceDetail />} />
          <Route path="sources/:id/edit" element={<SourceEdit />} />
          <Route path="evidence" element={<Evidence />} />
          <Route path="evidence/create" element={<EvidenceCreate />} />
          <Route path="evidence/:id" element={<EvidenceDetail />} />
          <Route path="evidence/:id/edit" element={<EvidenceEdit />} />
          <Route path="people" element={<People />} />
          <Route path="notes" element={<Notes />} />
          <Route path="compare" element={<Compare />} />
          <Route path="data-tools" element={<DataTools />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
