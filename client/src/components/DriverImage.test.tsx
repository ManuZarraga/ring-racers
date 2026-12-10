import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DriverImage } from './DriverImage';

const sonic = {
  name: 'Sonic',
  portraitPath: '/assets/characters/portraits/sonic.png',
  rankingIconPath: '/assets/characters/ranking/sonic.png',
  minimapIconPath: '/assets/characters/minimap/sonic.png',
};

describe('DriverImage', () => {
  it.each([
    ['portrait', sonic.portraitPath],
    ['ranking', sonic.rankingIconPath],
    ['minimap', sonic.minimapIconPath],
  ] as const)('selecciona el recurso %s', (variant, path) => {
    render(<DriverImage driver={sonic} variant={variant} />);
    expect(screen.getByRole('img', { name: sonic.name })).toHaveAttribute('src', path);
  });

  it('busca otra variante del mismo piloto si falta la solicitada o falla su carga', () => {
    render(<DriverImage driver={{ ...sonic, minimapIconPath: null }} variant="minimap" />);
    const image = screen.getByRole('img', { name: sonic.name });
    expect(image).toHaveAttribute('src', sonic.rankingIconPath);
    fireEvent.error(image);
    expect(screen.getByRole('img', { name: sonic.name })).toHaveAttribute(
      'src',
      sonic.portraitPath,
    );
  });

  it('usa el icono anterior y muestra una silueta accesible si tampoco está disponible', () => {
    render(
      <DriverImage
        driver={{ name: sonic.name, iconPath: '/assets/legacy.png' }}
        variant="ranking"
      />,
    );
    const image = screen.getByRole('img', { name: sonic.name });
    expect(image).toHaveAttribute('src', '/assets/legacy.png');
    fireEvent.error(image);
    expect(screen.getByRole('img', { name: sonic.name })).not.toHaveAttribute('src');
  });
});
