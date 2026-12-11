import { MyPostsPage, toMyPostsQuery } from "@/views/my-posts";

// 보관함 — 나의 글과 같은 화면을 보관한 글만으로 본다 (docs/adr/0007-archive-posts.md)
export default async function Page(props: PageProps<"/my-posts/archive">) {
  return <MyPostsPage {...toMyPostsQuery(await props.searchParams)} archived />;
}
