import { describe, expect, it } from "vitest";
import { toMyPostsQuery } from "./query";

describe("toMyPostsQuery", () => {
  it("쿼리가 없으면 1페이지·카테고리 없음·검색 없음이다", () => {
    expect(toMyPostsQuery({})).toEqual({ categoryId: null, page: 1, pinnedPage: 1, q: null });
  });

  it("카테고리·페이지·고정 글 페이지·검색어를 각각 읽는다", () => {
    expect(toMyPostsQuery({ categoryId: "c1", page: "3", pinnedPage: "2", q: " 리액트 " })).toEqual({
      categoryId: "c1",
      page: 3,
      pinnedPage: 2,
      q: "리액트",
    });
  });

  it("이상한 값은 기본값으로 돌아간다 (페이지는 1 이상의 정수, 카테고리·검색은 null)", () => {
    expect(toMyPostsQuery({ page: "abc", pinnedPage: "-5", categoryId: "", q: "  " })).toEqual({
      categoryId: null,
      page: 1,
      pinnedPage: 1,
      q: null,
    });
  });
});
