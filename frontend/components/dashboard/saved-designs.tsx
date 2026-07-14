'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, ShoppingCart, Trash2, Loader2, Bookmark } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth-context'

export function SavedDesigns() {
  const { token } = useAuth()
  const router = useRouter()
  const [designs, setDesigns] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    fetchDesigns()
  }, [token])

  const fetchDesigns = async () => {
    try {
      const res = await fetch("http://localhost:8000/api/client/designs", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        setDesigns(await res.json())
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this saved design?")) return
    try {
      const res = await fetch(`http://localhost:8000/api/client/designs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        fetchDesigns()
      }
    } catch (err) {
      console.error(err)
    }
  }

  const handleEdit = (design: any) => {
    localStorage.setItem("mapmaker_current_config", JSON.stringify(design.map_config))
    router.push("/dashboard/create")
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 flex items-center justify-center">
        <Loader2 className="size-5 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold">Saved designs</h2>
        <Button variant="ghost" size="sm" onClick={() => router.push("/dashboard/create")}>
          New design
        </Button>
      </div>

      {designs.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground text-xs font-semibold">
          No saved designs yet. Click "New design" to design your first custom map.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          {designs.map((design) => (
            <div
              key={design.id}
              className="group flex flex-col gap-3 rounded-lg border border-border p-3"
            >
              <div className="overflow-hidden rounded-md border border-border bg-muted/40 aspect-[4/5] flex flex-col items-center justify-center p-4">
                <Bookmark className="size-8 text-primary/40 mb-2" />
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                  {design.map_config?.theme || "Custom"} Style
                </span>
              </div>
              <div>
                <p className="font-medium text-sm">{design.name || "Untitled Design"}</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Zoom {design.map_config?.zoom || 12} · {design.map_config?.title || "CUSTOM CITY"}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" className="flex-1 cursor-pointer" onClick={() => handleEdit(design)}>
                  <Pencil className="size-3.5" data-icon="inline-start" />
                  Edit
                </Button>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-red-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                  onClick={() => handleDelete(design.id)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
