import { beforeEach, describe, expect, it } from 'vitest';
import { initSkillsBand } from './skillsBand';

const chip = (n: number, clone = false) =>
  `<li><a class="skillchip" href="#skill-${n}" data-skill="${n}" ${clone ? 'tabindex="-1"' : `aria-controls="skill-${n}" aria-expanded="false"`}>g${n}</a></li>`;

beforeEach(() => {
  document.body.innerHTML = `
    <section id="habilidades">
      <div data-skillband>
        <button data-toggle data-play="Reproducir" hidden>Pausar</button>
        <ul class="skillband__track">${chip(0)}${chip(1)}</ul>
        <ul class="skillband__track skillband__track--clone">${chip(0, true)}${chip(1, true)}</ul>
      </div>
      <section class="skillpanel" id="skill-0"><button data-close>Cerrar</button></section>
      <section class="skillpanel" id="skill-1"></section>
    </section>`;
  initSkillsBand();
});

const q = (s: string) => document.querySelector<HTMLElement>(s)!;
const click = (el: Element) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

describe('initSkillsBand', () => {
  it('opens the panel of the clicked group without following the anchor', () => {
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    q('[data-skill="1"]').dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(q('#skill-1').classList.contains('is-open')).toBe(true);
    expect(q('#skill-0').classList.contains('is-open')).toBe(false);
    expect(q('[data-skill="1"][aria-controls]').getAttribute('aria-expanded')).toBe('true');
    expect(q('[data-skillband]').hasAttribute('data-open')).toBe(true);
    // Todas las copias del grupo se marcan abiertas; las de los otros no.
    expect(document.querySelectorAll('[data-skill="1"].is-open').length).toBe(2);
    expect(document.querySelectorAll('[data-skill="0"].is-open').length).toBe(0);
  });
  it('also opens from the cloned chips and closes when clicked again', () => {
    click(q('.skillband__track--clone [data-skill="0"]'));
    expect(q('#skill-0').classList.contains('is-open')).toBe(true);
    click(q('.skillband__track--clone [data-skill="0"]'));
    expect(q('#skill-0').classList.contains('is-open')).toBe(false);
    expect(q('[data-skillband]').hasAttribute('data-open')).toBe(false);
  });
  it('closes with the close button and returns focus to its chip', () => {
    click(q('[data-skill="0"]'));
    click(q('[data-close]'));
    expect(q('#skill-0').classList.contains('is-open')).toBe(false);
    expect(document.activeElement).toBe(q('[data-skill="0"][aria-controls]'));
  });
  it('closes with Escape', () => {
    click(q('[data-skill="1"]'));
    document.getElementById('habilidades')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(q('#skill-1').classList.contains('is-open')).toBe(false);
  });
  it('shows the pause button and toggles the paused state and label', () => {
    const btn = q('[data-toggle]');
    expect(btn.hidden).toBe(false);
    click(btn);
    expect(q('[data-skillband]').hasAttribute('data-paused')).toBe(true);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(btn.textContent).toBe('Reproducir');
    click(btn);
    expect(q('[data-skillband]').hasAttribute('data-paused')).toBe(false);
    expect(btn.textContent).toBe('Pausar');
  });
});
