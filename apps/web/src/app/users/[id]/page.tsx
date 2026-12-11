import { toCategoryId, toPageNumber, toSearchQuery } from "@/shared/lib/pageParam";
import { UserPostsPage } from "@/views/user-posts";

export default async function Page(props: PageProps<"/users/[id]">) {
  const { id } = await props.params;
  const searchParams = await props.searchParams;
  const categoryId = toCategoryId(searchParams.categoryId);

  return (
    <UserPostsPage
      userId={id}
      categoryId={categoryId}
      page={toPageNumber(searchParams.page)}
      pinnedPage={toPageNumber(searchParams.pinnedPage)}
      q={toSearchQuery(searchParams.q)}
    />
  );
}
