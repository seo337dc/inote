import { toCategoryId, toPageNumber, toSearchQuery } from "@/shared/lib/pageParam";

type SearchParams = Record<string, string | string[] | undefined>;

// 나의 글 계열 화면(/my-posts, /my-posts/private, /my-posts/archive)이 공통으로 쓰는 쿼리(?categoryId·page·pinnedPage·q)를 읽는다.
export function toMyPostsQuery(searchParams: SearchParams) {
  return {
    categoryId: toCategoryId(searchParams.categoryId),
    page: toPageNumber(searchParams.page),
    pinnedPage: toPageNumber(searchParams.pinnedPage),
    q: toSearchQuery(searchParams.q),
  };
}
