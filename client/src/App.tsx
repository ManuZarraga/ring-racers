import { Flag, Route as RouteIcon } from 'lucide-react';
import { Route, Routes } from 'react-router';
import { Section } from './components/Section';
import { ActiveCupSummary } from './features/cups/ActiveCupSummary';
import { EmblematicTracks } from './features/tracks/EmblematicTracks';
import { AppLayout } from './layouts/AppLayout';
import { Home } from './pages/Home';
import { SectionPage } from './pages/SectionPage';
import { NotFound, UpcomingSection } from './pages/UpcomingSections';

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Home />} />
        <Route
          path="copa-en-curso"
          element={
            <SectionPage title="Copa en curso">
              <Section title="Estado" icon={<Flag size={17} />}>
                <ActiveCupSummary />
              </Section>
            </SectionPage>
          }
        />
        <Route path="escuderias" element={<UpcomingSection section="teams" />} />
        <Route path="pilotos" element={<UpcomingSection section="drivers" />} />
        <Route path="palmares" element={<UpcomingSection section="awards" />} />
        <Route path="historia" element={<UpcomingSection section="history" />} />
        <Route path="copas" element={<UpcomingSection section="cups" />} />
        <Route
          path="circuitos"
          element={
            <SectionPage title="Circuitos">
              <Section title="Circuitos emblemáticos" icon={<RouteIcon size={17} />}>
                <EmblematicTracks />
              </Section>
            </SectionPage>
          }
        />
        <Route path="administracion" element={<UpcomingSection section="admin" />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
