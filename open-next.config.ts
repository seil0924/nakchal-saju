import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// 미리 만든 쪽은 Workers 정적 자산에서 읽기 전용으로 내보낸다. KV·R2 를 쓰지 않아 무료 한도 안에서 돈다.
// 재검증은 없다. 예약 칼럼과 사이트맵은 하루 한 번 재배포로 갱신한다.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
