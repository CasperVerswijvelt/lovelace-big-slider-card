import { afterEach, describe, expect, it, vi } from 'vitest';
import type { BigSliderCard } from '../src/big-slider-card';
import { createCard, createEntity, mount } from './fixtures';

function pointer(card: BigSliderCard, type: string, x: number, startX = 100): void {
  const evt = Object.assign(new Event(type), { pageX: x, pageY: 20, pointerId: 1 }) as PointerEvent;
  card._handlePointer(evt, { relativeX: x - startX, relativeY: 0 } as never);
}

async function mountedCard(config = {}) {
  const entity = createEntity('light.test', 'on', { brightness: 128 });
  const made = createCard(entity, config);
  vi.spyOn(made.card, '_updateContainerSize').mockImplementation(() => {
    Reflect.set(made.card, 'containerWidth', 200);
    return true;
  });
  await mount(made.card);
  return made;
}

describe('touch reset and hold release', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each(['card', 'window'])('resets a stuck touch on %s level capture loss', async target => {
    const { card } = await mountedCard();
    pointer(card, 'pointerdown', 100);
    pointer(card, 'pointermove', 150);
    expect(card.hasAttribute('half-pressed')).toBe(true);
    expect(Reflect.get(card, '_shouldUpdate')).toBe(false);

    if (target === 'card') card.dispatchEvent(new Event('lostpointercapture'));
    else window.dispatchEvent(new Event('pagehide'));

    expect(card.hasAttribute('half-pressed')).toBe(false);
    expect(Reflect.get(card, 'isTap')).toBe(false);
    expect(Reflect.get(card, 'hasValidSlide')).toBe(false);
  });

  it('resets when the page becomes hidden, not when it becomes visible', async () => {
    const { card } = await mountedCard();
    pointer(card, 'pointerdown', 100);
    const state = vi.spyOn(document, 'visibilityState', 'get');
    state.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(card.hasAttribute('half-pressed')).toBe(true);
    state.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(card.hasAttribute('half-pressed')).toBe(false);
  });

  it('lets updates through again after a reset', async () => {
    vi.useFakeTimers();
    const { card } = await mountedCard();
    pointer(card, 'pointerdown', 100);
    pointer(card, 'pointermove', 150);
    card.dispatchEvent(new Event('lostpointercapture'));
    vi.advanceTimersByTime(10);
    expect(Reflect.get(card, '_shouldUpdate')).toBe(true);
  });

  it('recreates the gesture and releases every captured pointer on reset', async () => {
    const { card } = await mountedCard();
    const before = Reflect.get(card, 'slideGesture');
    const release = vi.fn();
    Reflect.set(card, 'releasePointerCapture', release);
    Reflect.set(card, 'setPointerCapture', vi.fn());
    Reflect.set(card, 'hasPointerCapture', () => true);
    for (const id of [3, 4]) {
      card.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerId: id }));
    }
    pointer(card, 'pointerdown', 100);
    card.dispatchEvent(new Event('lostpointercapture'));
    expect(release).toHaveBeenCalledWith(3);
    expect(release).toHaveBeenCalledWith(4);
    expect(Reflect.get(card, 'slideGesture')).not.toBe(before);
  });

  it('does not send a value for a late pointerup after a reset', async () => {
    const { card, callService } = await mountedCard();
    pointer(card, 'pointerdown', 100);
    pointer(card, 'pointermove', 160);
    card.dispatchEvent(new Event('lostpointercapture'));
    pointer(card, 'pointerup', 160);
    expect(callService).not.toHaveBeenCalled();
  });

  it.each(['pointerup', 'pointercancel'])('clears hasValidSlide on %s', async type => {
    const { card } = await mountedCard();
    pointer(card, 'pointerdown', 100);
    pointer(card, 'pointermove', 160);
    expect(Reflect.get(card, 'hasValidSlide')).toBe(true);
    pointer(card, type, 160);
    expect(Reflect.get(card, 'hasValidSlide')).toBe(false);
  });

  it.each(['pointerup', 'pointercancel'])('still unpresses on %s when the container had no size', async type => {
    const { card } = await mountedCard();
    vi.spyOn(card, '_updateContainerSize').mockReturnValue(false);
    Reflect.set(card, 'containerWidth', 0);
    pointer(card, 'pointerdown', 100);
    pointer(card, 'pointermove', 160);
    expect(Reflect.get(card, 'hasValidSlide')).toBe(false);
    expect(Reflect.get(card, 'isTap')).toBe(false);
    expect(card.hasAttribute('half-pressed')).toBe(true);
    const start = vi.spyOn(card, '_startUpdates');
    pointer(card, type, 160);
    expect(card.hasAttribute('half-pressed')).toBe(false);
    expect(start).toHaveBeenCalled();
  });

  it('resets the touch state when disconnected mid-touch and works after reconnect', async () => {
    const { card } = await mountedCard();
    pointer(card, 'pointerdown', 100);
    pointer(card, 'pointermove', 150);
    card.remove();
    expect(card.hasAttribute('half-pressed')).toBe(false);
    expect(Reflect.get(card, '_shouldUpdate')).toBe(true);
    expect(Reflect.get(card, 'slideGesture')).toBeUndefined();

    await mount(card);
    expect(Reflect.get(card, 'slideGesture')).toBeDefined();
    const tap = vi.spyOn(card, '_handleTap');
    pointer(card, 'pointerdown', 100);
    pointer(card, 'pointerup', 100);
    expect(tap).toHaveBeenCalledTimes(1);
  });

  it('removes the page listeners when disconnected', async () => {
    const { card } = await mountedCard();
    pointer(card, 'pointerdown', 100);
    card.remove();
    const reset = vi.spyOn(card, '_resetGesture');
    window.dispatchEvent(new Event('pagehide'));
    expect(reset).not.toHaveBeenCalled();
  });

  it('sends no value on release after a hold that did not move', async () => {
    vi.useFakeTimers();
    const { card, callService } = await mountedCard({ hold_time: 600 });
    pointer(card, 'pointerdown', 100);
    vi.advanceTimersByTime(600);
    expect(Reflect.get(card, 'isHold')).toBe(true);
    pointer(card, 'pointermove', 102);
    pointer(card, 'pointerup', 102);
    expect(callService).not.toHaveBeenCalled();
    expect(Reflect.get(card, 'isHold')).toBe(false);
  });

  it('sends the dragged value when the finger moves past the tap threshold after a hold', async () => {
    vi.useFakeTimers();
    const { card, callService } = await mountedCard({ hold_time: 600 });
    pointer(card, 'pointerdown', 100);
    vi.advanceTimersByTime(600);
    pointer(card, 'pointermove', 130);
    pointer(card, 'pointermove', 180);
    pointer(card, 'pointerup', 180);
    expect(callService).toHaveBeenCalledTimes(1);
    expect(callService.mock.calls[0][1]).toBe('turn_on');
    expect(Reflect.get(card, 'isHold')).toBe(false);
  });
});
