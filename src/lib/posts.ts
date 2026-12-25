import { getCollection } from 'astro:content';
import { visible } from '../site';

export async function getListedPosts() {
  const posts = await getCollection('posts', visible);
  return posts
    .map(({ id, data }) => ({
      id,
      data,
      listedDate: data.written ?? data.date,
    }))
    .sort((a, b) => b.listedDate.valueOf() - a.listedDate.valueOf());
}
