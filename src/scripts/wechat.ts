const site = 'https://y3code.softeehub.com';
const signer = 'https://wx-api.softeehub.com/v1/jssdk/signature';

interface Signature {
  appId: string;
  timestamp: number;
  nonceStr: string;
  signature: string;
}

interface ShareCard { title: string; link: string; imgUrl: string }
interface WeChat {
  config(options: Signature & { debug: boolean; jsApiList: string[] }): void;
  ready(callback: () => void): void;
  error(callback: () => void): void;
  updateAppMessageShareData(card: ShareCard & { desc: string }): void;
  updateTimelineShareData(card: ShareCard): void;
}

async function loadSDK() {
  const host = window as Window & { wx?: WeChat };
  for (const domain of ['res.wx.qq.com', 'res2.wx.qq.com']) {
    if (host.wx) break;
    await new Promise<void>(resolve => {
      const script = document.createElement('script');
      script.src = `https://${domain}/open/js/jweixin-1.6.0.js`;
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      const timer = setTimeout(finish, 5000);
      function finish() {
        clearTimeout(timer);
        script.remove();
        resolve();
      }
      script.onload = script.onerror = finish;
      document.head.append(script);
    });
  }
  return host.wx;
}

export async function configureSharing() {
  if (location.origin !== site || new URLSearchParams(location.search).has('eo_token')) return;
  const { wechatLink, wechatImage } = document.querySelector<HTMLElement>('[data-wechat-link]')?.dataset ?? {};
  if (!wechatLink || !wechatImage) return;
  const link = new URL(wechatLink, site);
  if (link.origin !== site) return;

  // 签名保留查询串原文；分享只用规范地址，不转发访问参数。
  const response = await fetch(signer, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: location.href.split('#')[0] }),
    credentials: 'omit', redirect: 'error', referrerPolicy: 'strict-origin',
    signal: AbortSignal.timeout?.(8000),
  });
  if (!response.ok) return;
  const { appId, timestamp, nonceStr, signature }: Signature = await response.json();
  if (typeof appId !== 'string' || !appId || !Number.isSafeInteger(timestamp) || timestamp <= 0 ||
      typeof nonceStr !== 'string' || !/^[a-f0-9]{32}$/i.test(nonceStr) ||
      typeof signature !== 'string' || !/^[a-f0-9]{40}$/i.test(signature)) return;

  const wx = await loadSDK();
  if (!wx?.updateAppMessageShareData || !wx.updateTimelineShareData) return;
  let failed = false;
  wx.error(() => { failed = true; });
  wx.config({
    debug: false, appId, timestamp, nonceStr, signature,
    jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData'],
  });
  wx.ready(() => {
    if (failed) return;
    const card = { title: document.title, link: link.href, imgUrl: new URL(wechatImage, site).href };
    const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content ?? '';
    wx.updateAppMessageShareData({ ...card, desc });
    wx.updateTimelineShareData(card);
  });
}
