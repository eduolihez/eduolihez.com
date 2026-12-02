import { describe, expect, it } from 'vitest';
import { evidenceCopy, evidenceHomeAnchor, evidencePaths, evidenceRows, isCredentialEvidence, issuerOf } from './evidencePage';
import { evidence } from '../config';

describe('evidencePage', () => {
  it('builds one row per credential/file evidence with real fields', () => {
    const rows = evidenceRows();
    const creds = evidence.filter((e) => e.kind === 'credential' || e.kind === 'file');
    expect(rows.map((r) => r.id)).toEqual(creds.map((e) => e.id));
    expect(rows.map((r) => r.id)).toContain('E-04');
    expect(rows[0].year).toBe('2026');
    expect(rows.every((r) => r.issuer && r.href)).toBe(true);
  });
  it('leaves out anchors and repos (they point at the home page or GitHub)', () => {
    expect(isCredentialEvidence(evidence.find((e) => e.id === 'E-05')!)).toBe(false);
    expect(isCredentialEvidence(evidence.find((e) => e.kind === 'repo')!)).toBe(false);
  });
  it('uses empty year when absent and the explicit issuer when present', () => {
    const base = { id: 'E-09', kind: 'repo', label: 'Repo X', href: 'https://a.b', family: 'project', symbol: 'Rx' } as const;
    expect(evidenceRows([base])[0].year).toBe('');
    expect(evidenceRows([{ ...base, issuer: 'Org' }])[0].issuer).toBe('Org');
  });
  it('resolves issuer from credentials or falls back to first word', () => {
    expect(issuerOf('Trend Micro Vision One AI Security Foundation')).toBe('Trend Micro');
    expect(issuerOf('Zzz unknown thing')).toBe('Zzz');
    expect(issuerOf('')).toBe('');
  });
  it('has copy and paths for every language', () => {
    for (const l of ['es', 'en', 'ca'] as const) {
      expect(evidenceCopy[l].h1).toBeTruthy();
      expect(evidencePaths[l]).toMatch(/\/$/);
    }
  });
  it('lists exactly the credential and file cells (E-01..E-04, E-08..E-10)', () => {
    expect(evidenceRows().map((r) => r.id)).toEqual(['E-01', 'E-02', 'E-03', 'E-04', 'E-08', 'E-09', 'E-10']);
  });
  it('explains in every language where the other cells live and links to #e-05', () => {
    for (const l of ['es', 'en', 'ca'] as const) {
      expect(evidenceCopy[l].note).toBeTruthy();
      expect(evidenceCopy[l].noteLink).toBeTruthy();
      expect(evidenceHomeAnchor[l]).toMatch(/^\/(en\/|ca\/)?#e-05$/);
    }
    expect(evidenceHomeAnchor.es).toBe('/#e-05');
  });
  it('has no em dash in any copy', () => {
    for (const l of ['es', 'en', 'ca'] as const) {
      for (const v of Object.values(evidenceCopy[l])) expect(v).not.toContain('—');
    }
  });
});
