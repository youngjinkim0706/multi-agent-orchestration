export function CommentList({
  comments,
}: {
  comments: Array<{
    id: string
    content: string
    createdAt: Date
    author: { name: string | null; email: string }
  }>
}) {
  if (comments.length === 0) {
    return <p className="text-sm text-gray-600">아직 코멘트가 없습니다.</p>
  }

  return (
    <ul className="space-y-3">
      {comments.map((comment) => (
        <li key={comment.id} className="rounded-md border p-4">
          <p className="text-sm font-medium">{comment.author.name ?? comment.author.email}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">{comment.content}</p>
          <p className="mt-2 text-xs text-gray-500">{comment.createdAt.toLocaleString('ko-KR')}</p>
        </li>
      ))}
    </ul>
  )
}
