import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export function TaskSearchForm({ defaultQuery = '' }: { defaultQuery?: string }) {
  return (
    <form className="flex gap-2">
      <Input name="q" placeholder="제목 또는 설명 검색" defaultValue={defaultQuery} />
      <Button type="submit">검색</Button>
    </form>
  )
}
