import { MyPostsPage, toMyPostsQuery } from "@/views/my-posts";

// 나의 글의 [비공개] 탭 — 나의 글과 같은 화면을 비공개로 설정한 글만으로 본다 (보관한 글·임시저장은 제외)
export default async function Page(props: PageProps<"/my-posts/private">) {
  return <MyPostsPage {...toMyPostsQuery(await props.searchParams)} privateOnly />;
}
