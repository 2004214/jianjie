import { useSiteContentContext } from '../context/SiteContentContext';

/**
 * 站点内容 hook：读取/写入个人简介站的内容（localStorage 持久化）。
 */
export function useSiteContent() {
    return useSiteContentContext();
}
