import { useEffect } from 'react'
import { Outlet, useMatches } from 'react-router'

// The deepest route with a title wins
export default function Titled() {
  const title = useMatches().findLast(({ handle }) => handle?.title)?.handle.title
  useEffect(() => { if (title) document.title = title }, [title])
  return <Outlet />
}
