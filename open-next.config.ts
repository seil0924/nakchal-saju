import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// 미리 만든 쪽은 Workers 정적 자산에서 읽기 전용으로 내보낸다. KV·R2 를 쓰지 않아 무료 한도 안에서 돈다.
// 재검증은 없다. 예약 칼럼과 사이트맵은 하루 한 번 재배포로 갱신한다.
// 캐시가 읽기 전용이라 다시 만들어도 담을 곳이 없다. revalidate 시간이 지난 쪽은 빌드 때 만든 것을 그대로 내보낸다.
// 대기열을 비워 두면 기본값(dummy)이 오류를 던져 그 쪽이 500 이 된다.
const noopQueue = { name: 'noop', send: async () => {} };

export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  queue: () => noopQueue,
  enableCacheInterception: true,
});
