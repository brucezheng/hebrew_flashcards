import { describe, expect, it } from 'vitest';
import { backSteps, entriesBack, leaveGuard, navigation, upSteps, type Timer } from './history';

/** A history.go that lands only when told to, and a timer that fires only when told to. */
function setup() {
  const went: number[] = [];
  const timers = new Map<number, () => void>();
  let next = 0;
  const timer: Timer = {
    set: (fn) => {
      timers.set(++next, fn);
      return next;
    },
    clear: (handle) => void timers.delete(handle as number),
  };
  const steps = backSteps((delta) => went.push(delta), timer);
  const fireTimers = () => [...timers.values()].forEach((fn) => fn());
  return { steps, went, timers, fireTimers };
}

describe('backSteps', () => {
  it('runs an action at once when no Back is on its way', () => {
    const { steps } = setup();
    const done: string[] = [];
    steps.whenSettled(() => done.push('now'));
    expect(done).toEqual(['now']);
  });

  it('goes back once until it lands, and runs what waited, in order, when it does', () => {
    const { steps, went } = setup();
    const done: string[] = [];
    steps.goBack();
    steps.goBack(3);
    expect(went).toEqual([-1]);
    expect(steps.isGoingBack()).toBe(true);
    steps.whenSettled(() => done.push('link'));
    steps.whenSettled(() => done.push('esc'));
    expect(done).toEqual([]);
    steps.landed();
    expect(done).toEqual(['link', 'esc']);
    expect(steps.isGoingBack()).toBe(false);
  });

  it('stops running waiting actions when one goes back again, until that Back lands', () => {
    const { steps, went } = setup();
    const done: string[] = [];
    steps.goBack();
    steps.whenSettled(() => {
      done.push('first Esc');
      steps.goBack();
    });
    steps.whenSettled(() => done.push('second Esc'));
    steps.landed();
    expect(done).toEqual(['first Esc']);
    expect(went).toEqual([-1, -1]);
    steps.landed();
    expect(done).toEqual(['first Esc', 'second Esc']);
  });

  it('tells watchers when a Back starts and lands', () => {
    const { steps } = setup();
    const seen: boolean[] = [];
    const stop = steps.watch(() => seen.push(steps.isGoingBack()));
    steps.goBack();
    steps.landed();
    stop();
    steps.goBack();
    expect(seen).toEqual([true, false]);
  });

  it('gives up on a Back that goes nowhere, and stops waiting for it once it lands', () => {
    const { steps, timers, fireTimers } = setup();
    const done: string[] = [];
    steps.goBack();
    steps.whenSettled(() => done.push('link'));
    fireTimers();
    expect(done).toEqual(['link']);
    expect(steps.isGoingBack()).toBe(false);

    steps.goBack();
    steps.landed();
    expect(timers.size).toBe(0);
  });
});

describe('upSteps', () => {
  it('goes back to the screen this one was opened from, and otherwise opens it', () => {
    expect(upSteps({ from: '/practice' }, '/practice')).toBe(1);
    expect(upSteps({ from: '/streak' }, '/practice')).toBe(0);
    expect(upSteps({}, '/')).toBe(0);
  });

  it("goes back past a lesson's pages to the screen it was opened from", () => {
    // /lessons/x/3, pushed from /2, pushed from the intro, opened from home.
    expect(upSteps({ from: '/lessons/x/2', origin: '/', depth: 2 }, '/')).toBe(3);
    // Pages opened from an address of their own: no screen to go back to.
    expect(upSteps({ from: '/lessons/x/2', depth: 1 }, '/')).toBe(0);
  });
});

describe('navigation', () => {
  it('pushes a new address, and replaces the one already showing', () => {
    expect(navigation('/', '/practice', false)).toBe('push');
    expect(navigation('/practice', '/practice', false)).toBe('replace');
    expect(navigation('/', '/practice', true)).toBe('replace');
  });
});

describe('leaveGuard', () => {
  it('leaves at once with nothing to ask about', () => {
    const guard = leaveGuard();
    const left: string[] = [];
    guard.before(() => left.push('a'));
    expect(left).toEqual(['a']);
    expect(guard.isOn()).toBe(false);
  });

  it("asks first, and leaves only if that's the answer", () => {
    const guard = leaveGuard();
    const left: string[] = [];
    let leave: (() => void) | null = null;
    guard.set((go) => (leave = go));
    guard.before(() => left.push('a'));
    expect(left).toEqual([]);
    // Kept reading, then left another way: that one is what runs.
    guard.before(() => left.push('b'));
    leave!();
    expect(left).toEqual(['b']);
  });

  it("doesn't ask again about what leaving itself does, or once it's over", () => {
    const guard = leaveGuard();
    const left: string[] = [];
    let asked = 0;
    guard.set((go) => (asked++, go()));
    guard.before(() => guard.before(() => left.push('a')));
    guard.set(() => asked++);
    guard.set(null);
    guard.before(() => left.push('b'));
    expect({ left, asked }).toEqual({ left: ['a', 'b'], asked: 1 });
  });
});

describe('entriesBack', () => {
  it('counts how far Back or Forward went, to undo it', () => {
    expect(entriesBack(3, 2)).toBe(1);
    expect(entriesBack(3, 0)).toBe(3);
    expect(entriesBack(3, 4)).toBe(-1);
  });

  it('takes an entry from before places were kept to be the one before', () => {
    expect(entriesBack(3, undefined)).toBe(1);
    expect(entriesBack(undefined, undefined)).toBe(1);
  });
});
