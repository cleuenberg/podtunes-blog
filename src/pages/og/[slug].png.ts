import type { APIRoute, GetStaticPaths } from 'astro';
import { useText } from '@/i18n/ui';
import { renderOgImage } from '@/lib/og-image';
import { getPosts, type Post } from '@/lib/posts';

export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return [
    { params: { slug: 'default' }, props: { post: undefined } },
    ...posts.map((post) => ({ params: { slug: post.id }, props: { post } })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<{ post?: Post }> = async ({ props }) => {
  const { post } = props;
  const t = useText(post?.data.lang);
  const cover = post?.data.cover?.src as { fsPath?: string } | undefined;
  const png = await renderOgImage(
    post
      ? {
          title: post.data.title,
          eyebrow: t.categories[post.data.category].label,
          coverPath: cover?.fsPath,
        }
      : { title: t.blogDescription },
  );
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png' },
  });
};
