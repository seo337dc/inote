"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CategoryFilter } from "@/features/filter-posts-by-category";
import { ArchiveActionBar } from "@/features/archive-posts";
import { PostFeed, PostListHeader } from "@/widgets/post-list";
import { PageLoading } from "@/shared/ui/page-loading";
import { LoadError } from "@/shared/ui/load-error";
import { useSession } from "@/shared/lib/auth-client";
import { useMyPosts } from "@/entities/post";
import { useCategories, buildCategoryTree, flattenCategoryTree, rollupCategoryCounts } from "@/entities/category";
import MyPostsTabs from "./MyPostsTabs";

type Props = {
  categoryId: string | null;
  page: number;
  pinnedPage: number;
  q: string | null;
  // true면 보관함(보관한 글만) — 같은 화면을 /my-posts/archive에서 쓴다
  archived?: boolean;
  // true면 비공개로 설정한 글만(보관한 글 제외) — 같은 화면을 /my-posts/private에서 쓴다
  privateOnly?: boolean;
};

// 나의 글 계열 화면(탭)별 경로·제목 — 같은 화면을 플래그로 재사용한다
const MY_POSTS_PATH = { posts: "/my-posts", private: "/my-posts/private", archive: "/my-posts/archive" } as const;
const MY_POSTS_TITLE = { posts: "나의 글", private: "비공개", archive: "보관함" } as const;

// 비어 있을 때 보여줄 안내 — 나의 글은 PostFeed의 기본 안내를 쓴다
const EMPTY_STATE = { posts: undefined, private: <PrivateEmpty />, archive: <ArchiveEmpty /> } as const;

// 선택한 글은 "어느 화면(목록·페이지·카테고리·검색)에서 골랐는지"와 함께 들고 있다 — 화면이 바뀌면 그 선택은 저절로 무효가 되어
// 안 보이는 글이 선택된 채로 보관되는 일이 없다.
type Selection = { scope: string; ids: ReadonlySet<string> };

export default function MyPostsPage({ categoryId, page, pinnedPage, q, archived = false, privateOnly = false }: Props) {
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const { data, isPending: isPostsPending, isError, refetch } = useMyPosts(
    page,
    pinnedPage,
    categoryId,
    q,
    archived,
    privateOnly,
  );
  const categoriesQuery = useCategories();
  const categoryTree = buildCategoryTree(categoriesQuery.data ?? []);
  const flatCategories = flattenCategoryTree(categoryTree);
  const [selecting, setSelecting] = useState(false);
  const [selection, setSelection] = useState<Selection>({ scope: "", ids: new Set() });

  useEffect(() => {
    if (!isSessionPending && !session) {
      router.replace("/login");
    }
  }, [isSessionPending, session, router]);

  // 불러오기에 실패했는데 보여줄 이전 목록도 없으면 로딩 화면에 갇히지 않고 안내 + 다시 시도
  if (!isSessionPending && session && isError && !data) {
    return <LoadError onRetry={() => void refetch()} />;
  }

  if (isSessionPending || !session || isPostsPending || !data) {
    return <PageLoading />;
  }

  const view = archived ? "archive" : privateOnly ? "private" : "posts";
  const basePath = MY_POSTS_PATH[view];
  const scope = `${basePath}|${page}|${pinnedPage}|${categoryId ?? ""}|${q ?? ""}`;
  const selectedIds = selection.scope === scope ? selection.ids : new Set<string>();
  const pageIds = [...data.pinned, ...data.items].map((post) => post.id);

  function toggle(id: string) {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelection({ scope, ids: next });
  }

  function closeSelecting() {
    setSelecting(false);
    setSelection({ scope: "", ids: new Set() });
  }

  // 상위 카테고리는 하위 글까지 합친 수로 보여준다 (눌렀을 때 하위 글까지 나오므로). 전체는 직속 합계 그대로
  const rolledCounts = rollupCategoryCounts(categoryTree, data.categoryCounts);
  const allCount = Object.values(data.categoryCounts).reduce((sum, n) => sum + n, 0);

  return (
    <div className="mx-auto flex max-w-5xl gap-10 px-4 py-6 lg:px-6 lg:py-10">
      {/* lg 미만에서는 카테고리 필터가 NavMobile의 햄버거 드로어 안에 들어가 있음 */}
      <div className="hidden lg:block">
        <CategoryFilter
          posts={[]}
          counts={rolledCounts}
          totalCount={allCount}
          activeCategoryId={categoryId}
          basePath={basePath}
          q={q}
          categories={flatCategories}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="mb-3 flex items-end justify-between">
          <MyPostsTabs current={view} />
          {data.total > 0 && (
            <button
              type="button"
              onClick={() => (selecting ? closeSelecting() : setSelecting(true))}
              className="pb-2 text-sm text-muted-foreground hover:text-zinc-800"
            >
              {selecting ? "선택 취소" : "선택"}
            </button>
          )}
        </div>
        <PostListHeader
          title={MY_POSTS_TITLE[view]}
          count={data.total}
          basePath={basePath}
          categoryId={categoryId}
          q={q}
          showWrite={!archived}
        />

        <PostFeed
          data={data}
          basePath={basePath}
          categoryId={categoryId}
          q={q}
          selection={selecting ? { selectedIds, onToggle: toggle } : undefined}
          emptyState={EMPTY_STATE[view]}
        />

        {selecting && (
          <ArchiveActionBar
            archived={archived}
            selectedIds={[...selectedIds]}
            pageIds={pageIds}
            onSelectPage={(ids) => setSelection({ scope, ids: new Set(ids) })}
            onClear={() => setSelection({ scope, ids: new Set() })}
            onDone={closeSelecting}
          />
        )}
      </div>
    </div>
  );
}

function ArchiveEmpty() {
  return (
    <div className="py-20 text-center">
      <p className="text-muted-foreground">보관한 글이 없어요.</p>
      <p className="mt-1 text-sm text-muted-foreground">나의 글에서 [선택]을 눌러 글을 보관함으로 옮길 수 있어요.</p>
    </div>
  );
}

function PrivateEmpty() {
  return (
    <div className="py-20 text-center">
      <p className="text-muted-foreground">비공개 글이 없어요.</p>
      <p className="mt-1 text-sm text-muted-foreground">글쓰기 화면의 공개 설정에서 [비공개]로 바꾼 글이 여기에 모여요.</p>
    </div>
  );
}
