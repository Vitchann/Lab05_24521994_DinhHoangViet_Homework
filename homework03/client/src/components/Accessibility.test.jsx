import { render, screen } from '@testing-library/react';
import axe from 'axe-core';
import { expect, it } from 'vitest';
import SignIn from './SignIn.jsx';

function luminance(hex) {
  const rgb = hex.slice(1).match(/.{2}/g).map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2);
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}

it('has no axe WCAG 2.1 A/AA violations in the sign-in setup state', async () => {
  document.documentElement.lang = 'en';
  const { container } = render(<SignIn onError={() => {}} />);
  expect(screen.getByRole('heading', { name: /make room for a good conversation/i })).toBeInTheDocument();
  const result = await axe.run(container, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
  expect(result.violations.map(({ id, help }) => `${id}: ${help}`)).toEqual([]);
});

it('keeps the main text and control palette at 4.5:1 or above', () => {
  const pairs = [
    ['#202c29', '#ffffff'], ['#20332c', '#ffffff'], ['#21352e', '#ffffff'],
    ['#26332e', '#ffffff'], ['#596662', '#ffffff'], ['#526b5d', '#ffffff'],
    ['#596761', '#ffffff'], ['#56645e', '#ffffff'], ['#58665f', '#ffffff'],
    ['#586860', '#ffffff'], ['#526058', '#ffffff'], ['#526058', '#ffffff'],
    ['#1a6c50', '#ffffff'], ['#396a55', '#ffffff'], ['#2d654d', '#ffffff'],
    ['#346448', '#ffffff'], ['#476051', '#ffffff'],
    ['#526058', '#fbfcfa'], ['#526058', '#fbfcfb'], ['#34443d', '#ffffff'],
    ['#33483c', '#ffffff'], ['#365e4a', '#ffffff'], ['#385c48', '#ffffff'],
    ['#28352f', '#f5f7f4'], ['#4d6156', '#edf0eb'], ['#265b42', '#d9e9de'],
    ['#414b78', '#e3e8fa'], ['#684324', '#f8ebdc'], ['#9d2c27', '#ffffff'],
    ['#942d28', '#ffffff'], ['#ffffff', '#26694d'], ['#ffffff', '#1c563e'],
    ['#25362f', '#e9f4ec'], ['#285c3d', '#e9f3eb'],
  ];
  for (const [foreground, background] of pairs) {
    const ratio = (Math.max(luminance(foreground), luminance(background)) + 0.05)
      / (Math.min(luminance(foreground), luminance(background)) + 0.05);
    expect(ratio, `${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5);
  }
});
