import { describe, expect, it } from 'vitest';
import { legacyPostRedirect, postSlashRedirect } from './legacy';

describe('legacyPostRedirect', () => {
  const r = (u: string) => legacyPostRedirect(new URL(`https://eduolihez.com${u}`));
  it('redirige ?slug= en los tres idiomas', () => {
    expect(r('/blog/post/?slug=mi-post')).toBe('/blog/post/mi-post/');
    expect(r('/en/blog/post?slug=my-post')).toBe('/en/blog/post/my-post/');
    expect(r('/ca/blog/post/?slug=el-meu-post')).toBe('/ca/blog/post/el-meu-post/');
  });
  it('postSlashRedirect: sin barra va a la version con barra (301 en el Worker)', () => {
    const p = (u: string) => postSlashRedirect(new URL(`https://eduolihez.com${u}`));
    expect(p('/blog/post')).toBe('/blog/post/');
    expect(p('/en/blog/post')).toBe('/en/blog/post/');
    expect(p('/ca/blog/post?x=1')).toBe('/ca/blog/post/?x=1');
    expect(p('/blog/post/')).toBeNull();
    expect(p('/blog/otro')).toBeNull();
  });
  it('ignora sin slug o con slug invalido', () => {
    expect(r('/blog/post/')).toBeNull();
    expect(r('/blog/post/?slug=../x')).toBeNull();
    expect(r('/blog/post/?slug=')).toBeNull();
    expect(r('/blog/otro/?slug=a')).toBeNull();
  });
});
