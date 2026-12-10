import {
  BookOpen,
  CalendarDays,
  Flag,
  House,
  Landmark,
  Route,
  Settings2,
  Shield,
  Trophy,
  UsersRound,
} from 'lucide-react';

export const navigation = [
  { path: '/', title: 'Inicio', icon: House },
  { path: '/copa-en-curso', title: 'Copa en curso', icon: Flag },
  { path: '/escuderias', title: 'Escuderías', icon: Shield },
  { path: '/pilotos', title: 'Pilotos', icon: UsersRound },
  { path: '/palmares', title: 'Palmarés', icon: Trophy },
  { path: '/historia', title: 'Historia', icon: Landmark },
  { path: '/copas', title: 'Copas', icon: CalendarDays },
  { path: '/circuitos', title: 'Circuitos', icon: Route },
  { path: '/reglamento', title: 'Reglamento', icon: BookOpen },
  { path: '/administracion', title: 'Administración', icon: Settings2 },
];
