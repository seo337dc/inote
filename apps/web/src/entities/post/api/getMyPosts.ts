import { api } from "@/shared/lib/api";
import type { MyPostListPage } from "../model/types";

// archived가 true면 보관함(보관한 글만, 보관 시각 최신순), 아니면 보관한 글을 뺀 나의 글.
// privateOnly가 true면 그 중 비공개로 설정한 글만(isPrivate=true) — 나의 글의 [비공개] 탭
export function getMyPosts(
  page: number,
  pinnedPage: number,
  categoryId: string | null,
  q: string | null = null,
  archived = false,
  privateOnly = false,
) {
  const params = new URLSearchParams({ page: String(page), pinnedPage: String(pinnedPage) });
  if (categoryId) params.set("categoryId", categoryId);
  if (q) params.set("q", q);
  if (archived) params.set("archived", "true");
  if (privateOnly) params.set("isPrivate", "true");
  return api.get<MyPostListPage>(`/blog/posts/mine?${params}`);
}
