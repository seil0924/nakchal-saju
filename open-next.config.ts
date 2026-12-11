import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Cloudflare Workers 배포 설정 (2026-12-09, Vercel 하루 배포 한도 때문에 이전).
//
// 🔒 무료 워커는 요청당 CPU 10ms 다. 페이지를 요청마다 그리면 넘는다.
//    빌드 때 굳은 페이지는 정적 파일(assets)에서 바로 꺼내 주게 한다.
// ⚠️ 이 캐시는 읽기 전용이다. revalidate 를 단 페이지는 배포할 때 한 번 굳고 다음 배포까지 그대로다.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
