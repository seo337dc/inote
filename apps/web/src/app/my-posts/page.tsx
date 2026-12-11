import { MyPostsPage, toMyPostsQuery } from "@/views/my-posts";

export default async function Page(props: PageProps<"/my-posts">) {
  return <MyPostsPage {...toMyPostsQuery(await props.searchParams)} />;
}
