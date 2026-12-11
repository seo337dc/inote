import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Folder } from "lucide-react";
import { registerSlotAction } from "@/shared/lib/slot-actions";
import { http, HttpResponse } from "msw";
import { server } from "@/test/msw/server";
import { TEST_API_URL } from "@/test/msw/handlers";
import { renderWithQueryClient } from "@/test/render";
import { makePostListPage } from "@/test/fixtures/posts";
import { useSession } from "@/shared/lib/auth-client";
import NavMobile from "./NavMobile";

// 경로를 테스트마다 바꿔 가며 쓴다 (vi.mock은 파일 맨 위로 올라가므로 hoisted로 값을 공유)
const nav = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/shared/lib/auth-client", () => ({ useSession: vi.fn() }));
// 이 테스트의 관심사는 헤더 배치뿐 — 서버·세션이 필요한 자식은 비운다
vi.mock("./DraftNotificationBell", () => ({ default: () => <div data-testid="bell" /> }));
vi.mock("./AuthNavAction", () => ({ default: () => null }));

const offs: Array<() => void> = [];
afterEach(() => {
  while (offs.length) offs.pop()!();
  nav.pathname = "/";
});

function header() {
  return document.querySelector("header") as HTMLElement;
}

describe("NavMobile 헤더 배치", () => {
  it("왼쪽 슬롯에 등록된 것이 없어도 3칸 구조라서 로고가 가운데 칸에 있다", () => {
    render(<NavMobile />);

    const [left, center, right] = Array.from(header().children);
    expect(left.children).toHaveLength(0);
    expect(center.matches('a[href="/"]')).toBe(true); // 로고 링크가 가운데 칸
    expect(right.querySelector('[data-testid="bell"]')).not.toBeNull();
    expect(screen.getByRole("button", { name: "메뉴 열기" })).toBeInTheDocument();
  });

  it("왼쪽 슬롯에 등록한 버튼이 왼쪽에 나타나고 누르면 등록한 동작이 실행된다", async () => {
    const onClick = vi.fn();
    render(<NavMobile />);
    act(() => {
      offs.push(
        registerSlotAction({ id: "settings", slot: "header-left", label: "글 설정", icon: Folder, onClick }),
      );
    });

    const button = screen.getByRole("button", { name: "글 설정" });
    expect(Array.from(header().children)[0]).toContainElement(button);
    expect(Array.from(header().children)[1].matches('a[href="/"]')).toBe(true);

    await userEvent.setup().click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("dock 슬롯에 등록한 버튼은 헤더 왼쪽에 나타나지 않는다", () => {
    render(<NavMobile />);
    act(() => {
      offs.push(registerSlotAction({ id: "memo", label: "메모", icon: Folder, onClick: vi.fn() }));
    });

    expect(screen.queryByRole("button", { name: "메모" })).toBeNull();
  });
});

// 나의 글 계열 화면에서는 메뉴 시트 안에 카테고리 필터가 들어간다 (넓은 화면의 사이드바가 없으므로)
describe("NavMobile 메뉴 시트의 나의 글 카테고리 필터", () => {
  const CATEGORY = {
    id: "c1",
    userId: "u1",
    name: "학습",
    parentId: null,
    depth: 1,
    position: 0,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };

  function serve(onMine?: (url: URL) => void) {
    vi.mocked(useSession).mockReturnValue({ data: { user: { id: "u1" } }, isPending: false } as unknown as ReturnType<typeof useSession>);
    server.use(
      http.get(`${TEST_API_URL}/api/v1/blog/posts/mine`, ({ request }) => {
        onMine?.(new URL(request.url));
        return HttpResponse.json({ ...makePostListPage({ items: [], total: 0 }), categoryCounts: { c1: 2 } });
      }),
      http.get(`${TEST_API_URL}/api/v1/categories`, () => HttpResponse.json([CATEGORY])),
    );
  }

  async function openMenu() {
    await userEvent.setup().click(screen.getByRole("button", { name: "메뉴 열기" }));
  }

  it("비공개 탭(/my-posts/private)에서도 필터가 보이고, 링크가 비공개 탭 경로를 유지하며, 비공개 글 기준으로 개수를 가져온다", async () => {
    nav.pathname = "/my-posts/private";
    const urls: URL[] = [];
    serve((url) => urls.push(url));

    renderWithQueryClient(<NavMobile />);
    await openMenu();

    const link = await screen.findByRole("link", { name: /학습/ });
    expect(link).toHaveAttribute("href", "/my-posts/private?categoryId=c1");
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every((u) => u.searchParams.get("isPrivate") === "true")).toBe(true);
  });

  it("나의 글(/my-posts)에서는 isPrivate 없이 개수를 가져온다", async () => {
    nav.pathname = "/my-posts";
    const urls: URL[] = [];
    serve((url) => urls.push(url));

    renderWithQueryClient(<NavMobile />);
    await openMenu();

    await screen.findByRole("link", { name: /학습/ });
    expect(urls.every((u) => !u.searchParams.has("isPrivate"))).toBe(true);
  });

  it("임시저장(/my-posts/drafts)이나 다른 화면에서는 카테고리 필터가 없다", async () => {
    nav.pathname = "/my-posts/drafts";
    serve();

    renderWithQueryClient(<NavMobile />);
    await openMenu();

    expect(screen.queryByRole("link", { name: /학습/ })).toBeNull();
  });
});
