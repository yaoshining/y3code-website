import { getImage } from 'astro:assets';
import { home, type Lang } from './site';

export async function sharing(lang: Lang, path: string, site: URL | undefined) {
  const url = home(lang) + path;
  const thumbnail = await getImage({
    src: import('../../design/Y3-Code-Website-Icon.png'),
    width: 320, format: 'jpeg', background: '#0c0b16', quality: 88,
  });
  return {
    'data-wechat-link': site ? new URL(url, site).href : url,
    'data-wechat-image': thumbnail.src,
  };
}
