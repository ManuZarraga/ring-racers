import { lazy, Suspense } from 'react';
import { Route as RouteIcon } from 'lucide-react';
import { Route, Routes } from 'react-router';
import { Section } from './components/Section';
import { AwardsPage, CircuitAwards, HistoryPage } from './features/competition/ArchivePages';
import { CompetitionData } from './features/competition/CompetitionData';
import { CupPage, CupsPage } from './features/competition/CupPages';
import { TeamsPage } from './features/competition/ParticipantHistory';
import { DriverDirectory } from './features/drivers/DriverDirectory';
import { EmblematicTracks } from './features/tracks/EmblematicTracks';
import { AppLayout } from './layouts/AppLayout';
import { Home } from './pages/Home';
import { SectionPage } from './pages/SectionPage';
import { NotFound } from './pages/UpcomingSections';

const RulesPage = lazy(() => import('./pages/RulesPage'));
const AdminPage = lazy(() => import('./features/competition/AdminPage'));

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route path="copa-en-curso" element={<CupPage active />} />
        <Route path="escuderias/:teamId?" element={<TeamsPage />} />
        <Route path="pilotos/:driverId?" element={<DriverDirectory />} />
        <Route path="palmares" element={<AwardsPage />} />
        <Route path="historia" element={<HistoryPage />} />
        <Route path="copas" element={<CupsPage />} />
        <Route path="copas/:cupNumber" element={<CupPage />} />
        <Route
          path="circuitos"
          element={
            <SectionPage title="Circuitos">
              <Section title="Circuitos emblemáticos" icon={<RouteIcon size={17} />}>
                <EmblematicTracks />
              </Section>
              <h2>Ganadores registrados</h2>
              <CompetitionData>{(view) => <CircuitAwards view={view} />}</CompetitionData>
            </SectionPage>
          }
        />
        <Route
          path="reglamento"
          element={
            <Suspense fallback={<SectionPage title="Reglamento">Cargando artículos…</SectionPage>}>
              <RulesPage />
            </Suspense>
          }
        />
        <Route
          path="administracion/:section?"
          element={
            <Suspense
              fallback={<SectionPage title="Administración">Cargando administración…</SectionPage>}
            >
              <AdminPage />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
