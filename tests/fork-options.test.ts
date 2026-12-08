import { describe, expect, it } from 'vitest';
import { createCard, createEntity, mount, setCurrentValue } from './fixtures';

const colors = {
  background_color: 'bg-off', background_color_on: 'bg-on',
  text_color: 'text-off', text_color_on: 'text-on',
  secondary_text_color: 'sec-off', secondary_text_color_on: 'sec-on',
  icon_color: 'icon-on', icon_color_off: 'icon-off',
};
const read = (card: HTMLElement, name: string) => card.style.getPropertyValue(name);

describe('fork styling options', () => {
  it('uses the on colors for an active light and the off colors for an off light', async () => {
    const on = createCard(createEntity('light.a', 'on', { brightness: 128 }), colors).card;
    await mount(on);
    expect(read(on, '--bsc-background')).toBe('bg-on');
    expect(read(on, '--bsc-primary-text-color')).toBe('text-on');
    expect(read(on, '--bsc-secondary-text-color')).toBe('sec-on');
    expect(read(on, '--bsc-icon-color')).toBe('icon-on');

    const off = createCard(createEntity('light.b', 'off'), colors).card;
    await mount(off);
    expect(read(off, '--bsc-background')).toBe('bg-off');
    expect(read(off, '--bsc-primary-text-color')).toBe('text-off');
    expect(read(off, '--bsc-secondary-text-color')).toBe('sec-off');
    expect(read(off, '--bsc-icon-color')).toBe('icon-off');
  });

  it('falls back to the plain color when no on color is set', async () => {
    const card = createCard(createEntity('light.a', 'on'), { background_color: 'bg', text_color: 'text' }).card;
    await mount(card);
    expect(read(card, '--bsc-background')).toBe('bg');
    expect(read(card, '--bsc-primary-text-color')).toBe('text');
  });

  it('prefers icon_off_color over its alias icon_color_off', () => {
    const card = createCard(createEntity('light.a', 'off'), { icon_off_color: 'a', icon_color_off: 'b' }).card;
    expect(Reflect.get(card, '_config').icon_off_color).toBe('a');
  });

  it('switches to the on colors while an off light is dragged above zero', async () => {
    const card = createCard(createEntity('light.b', 'off'), colors).card;
    await mount(card);
    expect(read(card, '--bsc-background')).toBe('bg-off');
    card._stopUpdates();
    setCurrentValue(card, 40);
    card._updateColors();
    expect(read(card, '--bsc-background')).toBe('bg-on');
    expect(read(card, '--bsc-icon-color')).toBe('icon-on');
    setCurrentValue(card, 0);
    card._updateColors();
    expect(read(card, '--bsc-background')).toBe('bg-off');
  });

  it('applies icon padding and text font weight', async () => {
    const card = createCard(createEntity('light.a', 'on'), { icon_padding: 20, text_font_weight: '500' }).card;
    await mount(card);
    expect(read(card, '--bsc-icon-padding')).toBe('20px');
    expect(read(card, '--bsc-text-font-weight')).toBe('500');
  });
});
