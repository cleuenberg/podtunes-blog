import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkArticle } from '../check-articles.ts';

const article = (frontmatter: string, body = 'Text.\n') =>
  `---\ntitle: Test\n${frontmatter}\n---\n${body}`;
const DRAFT = 'status: draft\naiAssisted: true';

describe('checkArticle', () => {
  it('accepts plain Markdown with known components and code', () => {
    const body =
      'A `{value}` and `<podcast:guid>`.\n\n```xml\n<a>{x}</a>\n```\n\n<Track feedGuid="1" />\n';
    assert.deepEqual(checkArticle(article('status: published', body)), []);
  });

  it('rejects TODO in published articles only', () => {
    const body = 'TODO: own take\n';
    assert.equal(checkArticle(article('status: published', body)).length, 1);
    assert.deepEqual(checkArticle(article('status: draft', body)), []);
  });

  it('finds TODO in the frontmatter of published articles', () => {
    const problems = checkArticle(
      article("status: 'published'\ndisclosure: 'TODO: ask'"),
    );
    assert.match(problems.join(), /TODO/);
  });

  it('rejects code, HTML and unknown components', () => {
    for (const body of [
      'Hello {process.env.SECRET}\n',
      "import x from 'node:fs'\n",
      'export const a = 1\n',
      '<script>alert(1)</script>\n',
      '<Unknown />\n',
      '<Track title={process.env.SECRET} />\n',
      '<Track {...process.env} />\n',
      // Looks like code, but is not.
      'a \\`{process.env.SECRET}\\` b\n',
      '# a `\n{process.env.SECRET}\n# b `\n',
      '![x](https://example.com/pixel.png)\n',
      '[x](javascript:alert(1))\n',
    ]) {
      assert.notDeepEqual(
        checkArticle(article('status: draft', body)),
        [],
        body,
      );
    }
  });

  it('rejects a frontmatter that Astro would end earlier', () => {
    const source = article('status: draft\n+++\n{process.env.SECRET}');
    assert.notDeepEqual(checkArticle(source), []);
  });

  it('reads the status like YAML does', () => {
    const source = article('status: published # now', 'TODO: x\n');
    assert.match(checkArticle(source).join(), /TODO/);
  });

  it('holds drafts to the pipeline rules', () => {
    const options = { draft: true, slug: 'a-good-slug' };
    assert.deepEqual(checkArticle(article(DRAFT), options), []);
    for (const bad of [
      'status: published\naiAssisted: true',
      'status: draft\naiAssisted: false',
      `${DRAFT}\npublishedAt: 2027-01-01`,
      `${DRAFT}\nnostrEventId: abc`,
    ]) {
      assert.notDeepEqual(checkArticle(article(bad), options), [], bad);
    }
    for (const slug of ['Bad Slug', '../x', 'archive']) {
      assert.notDeepEqual(
        checkArticle(article(DRAFT), { draft: true, slug }),
        [],
      );
    }
  });
});
