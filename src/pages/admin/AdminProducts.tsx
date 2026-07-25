import { useState, useMemo, useRef, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { apiGet, apiPatch, apiPost, apiDelete, getToken } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { toast } from 'sonner'
import { Plus, Pencil, Trash2, Search, X, Eye, EyeOff, Upload, ImageIcon, GripVertical } from 'lucide-react'
import type { Product } from '@/types'

interface ProductForm {
  name: string
  telugu_name: string
  description: string
  price: string
  unit: string
  category: Product['category']
  in_stock: boolean
  seasonal: boolean
  is_hero: boolean
  is_hidden: boolean
  image_url: string
  sort_order: string
}

const EMPTY: ProductForm = {
  name: '', telugu_name: '', description: '',
  price: '', unit: 'Per Box', category: 'specialty',
  in_stock: true, seasonal: false, is_hero: false, is_hidden: false,
  image_url: '', sort_order: '0',
}

function productToForm(p: Product): ProductForm {
  return {
    name: p.name ?? '',
    telugu_name: p.telugu_name ?? '',
    description: p.description ?? '',
    price: p.price != null ? String(p.price) : '',
    unit: p.unit ?? 'Per Box',
    category: (p.category ?? 'specialty') as Product['category'],
    in_stock: Boolean(p.in_stock),
    seasonal: Boolean(p.seasonal),
    is_hero: Boolean(p.is_hero),
    is_hidden: Boolean(p.is_hidden),
    image_url: p.image_url ?? '',
    sort_order: p.sort_order != null ? String(p.sort_order) : '0',
  }
}

function formToPayload(f: ProductForm) {
  return {
    ...f,
    price: parseFloat(f.price) || 0,
    sort_order: parseInt(f.sort_order) || 0,
  }
}

const API_BASE = import.meta.env.VITE_API_URL || '/api'

async function uploadProductImage(file: File): Promise<string> {
  const token = getToken()
  const fd = new FormData()
  fd.append('image', file)
  const res = await fetch(`${API_BASE}/upload/product-image`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: fd,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error((err as { error?: string }).error || 'Upload failed')
  }
  const { url } = await res.json()
  return url as string
}

function ProductModal({
  title,
  initial,
  onClose,
  onSave,
  saving,
}: {
  title: string
  initial: ProductForm
  onClose: () => void
  onSave: (data: ProductForm) => void
  saving: boolean
}) {
  const [form, setForm] = useState<ProductForm>(initial)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function handle(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) { toast.error('Name is required'); return }
    onSave(form)
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadProductImage(file)
      setForm(f => ({ ...f, image_url: url }))
      toast.success('Image uploaded')
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <form
        className="bg-card border rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto space-y-4"
        onClick={e => e.stopPropagation()}
        onSubmit={handle}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <button type="button" onClick={onClose} className="text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Image upload */}
        <div>
          <label className="text-sm font-medium mb-1 block">Product Image</label>
          <div className="flex gap-3 items-start">
            <div className="h-20 w-20 rounded-lg border bg-muted flex-shrink-0 overflow-hidden flex items-center justify-center">
              {form.image_url ? (
                <img src={form.image_url} alt="Product" className="h-full w-full object-cover" />
              ) : (
                <ImageIcon className="h-8 w-8 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <input
                ref={fileRef}
                type="file"
                accept=".jpg,.jpeg,.png,.svg"
                className="hidden"
                onChange={handleImageChange}
              />
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5 mr-1" />
                {uploading ? 'Uploading…' : 'Choose image'}
              </Button>
              <p className="text-xs text-muted-foreground">JPG, PNG or SVG · Max 5 MB</p>
              {form.image_url && (
                <button
                  type="button"
                  className="text-xs text-destructive hover:underline"
                  onClick={() => setForm(f => ({ ...f, image_url: '' }))}
                >
                  Remove image
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block">Name *</label>
          <Input
            required
            placeholder="Product name"
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block">Telugu Name</label>
          <Input
            placeholder="తెలుగు పేరు (optional)"
            value={form.telugu_name}
            onChange={e => setForm(f => ({ ...f, telugu_name: e.target.value }))}
          />
        </div>

        <div>
          <label className="text-sm font-medium mb-1 block">Description</label>
          <Textarea
            rows={3}
            placeholder="Short product description"
            value={form.description}
            onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium mb-1 block">Price (₹) *</label>
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={form.price}
              onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
            />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Unit</label>
            <Input
              placeholder="Per Box"
              value={form.unit}
              onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium mb-1 block">Category</label>
            <Select
              value={form.category}
              onValueChange={v => setForm(f => ({ ...f, category: v as Product['category'] }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="specialty">Specialty</SelectItem>
                <SelectItem value="curry">Curry</SelectItem>
                <SelectItem value="fry">Fry</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Sort Order</label>
            <Input
              type="number"
              min="0"
              placeholder="0"
              value={form.sort_order}
              onChange={e => setForm(f => ({ ...f, sort_order: e.target.value }))}
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium mb-2 block">Flags</label>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={form.in_stock ? 'default' : 'outline'}
              onClick={() => setForm(f => ({ ...f, in_stock: !f.in_stock }))}
            >
              {form.in_stock ? '✓ ' : ''}In Stock
            </Button>
            <Button
              type="button"
              size="sm"
              variant={form.seasonal ? 'secondary' : 'outline'}
              onClick={() => setForm(f => ({ ...f, seasonal: !f.seasonal }))}
            >
              {form.seasonal ? '✓ ' : ''}Seasonal
            </Button>
            <Button
              type="button"
              size="sm"
              variant={form.is_hero ? 'default' : 'outline'}
              className={form.is_hero ? 'bg-amber-600 hover:bg-amber-700' : ''}
              onClick={() => setForm(f => ({ ...f, is_hero: !f.is_hero }))}
            >
              {form.is_hero ? '✓ ' : ''}Signature
            </Button>
            <Button
              type="button"
              size="sm"
              variant={form.is_hidden ? 'secondary' : 'outline'}
              className={form.is_hidden ? 'bg-slate-500 hover:bg-slate-600 text-white' : ''}
              onClick={() => setForm(f => ({ ...f, is_hidden: !f.is_hidden }))}
            >
              {form.is_hidden ? '✓ Hidden' : 'Hidden'}
            </Button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving || uploading}>
            {saving ? 'Saving…' : 'Save Product'}
          </Button>
        </div>
      </form>
    </div>
  )
}

export default function AdminProducts() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [editProduct, setEditProduct] = useState<Product | null>(null)
  const [deleteId, setDeleteId] = useState<string | null>(null)

  // Drag-and-drop state
  const [dragList, setDragList] = useState<Product[] | null>(null)
  const dragFromIdx = useRef<number | null>(null)
  const isDragging = useRef(false)

  // OLD: fetched public products endpoint — did not include hidden products
  // queryFn: () => apiGet<Product[]>('/products').then(d => d || []),
  // NEW: fetches admin endpoint that returns all products including hidden
  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => apiGet<Product[]>('/products/admin').then(d => d || []),
  })

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    if (!q) return products
    return products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.telugu_name?.toLowerCase() ?? '').includes(q) ||
      (p.description?.toLowerCase() ?? '').includes(q)
    )
  }, [products, search])

  // What actually renders — drag reorder overrides filtered when active
  const displayList = dragList ?? filtered
  const canDrag = !search

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-products'] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }

  const toggle = useMutation({
    mutationFn: ({ id, field, value }: { id: string; field: string; value: boolean }) =>
      apiPatch(`/products/${id}`, { [field]: value }),
    onSuccess: () => { invalidate(); toast.success('Updated') },
    onError: (e: Error) => toast.error(e.message),
  })

  const create = useMutation({
    mutationFn: (data: ProductForm) => apiPost('/products', formToPayload(data)),
    onSuccess: () => { invalidate(); toast.success('Product created'); setAddOpen(false) },
    onError: (e: Error) => toast.error(e.message),
  })

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProductForm }) =>
      apiPatch(`/products/${id}`, formToPayload(data)),
    onSuccess: () => { invalidate(); toast.success('Product updated'); setEditProduct(null) },
    onError: (e: Error) => toast.error(e.message),
  })

  const remove = useMutation({
    mutationFn: (id: string) => apiDelete(`/products/${id}`),
    onSuccess: () => { invalidate(); toast.success('Product deleted'); setDeleteId(null) },
    onError: (e: Error) => toast.error(e.message),
  })

  const reorder = useMutation({
    mutationFn: (items: { id: string; sort_order: number }[]) =>
      apiPatch('/products/reorder', items),
    onSuccess: () => { invalidate(); toast.success('Order saved') },
    onError: (e: Error) => { toast.error(e.message); invalidate() },
  })

  const handleDragStart = useCallback((idx: number) => {
    if (!canDrag) return
    dragFromIdx.current = idx
    isDragging.current = true
    setDragList([...filtered])
  }, [canDrag, filtered])

  const handleDragEnter = useCallback((idx: number) => {
    const from = dragFromIdx.current
    if (from === null || from === idx) return
    dragFromIdx.current = idx
    setDragList(prev => {
      if (!prev) return prev
      const next = [...prev]
      const [moved] = next.splice(from, 1)
      next.splice(idx, 0, moved)
      return next
    })
  }, [])

  const handleDragEnd = useCallback(() => {
    isDragging.current = false
    setDragList(prev => {
      if (prev) {
        reorder.mutate(prev.map((p, i) => ({ id: p.id, sort_order: i })))
      }
      return null
    })
    dragFromIdx.current = null
  }, [reorder])

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h2 className="font-display text-xl font-bold">Products</h2>
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-1" />
          Add Product
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          className="pl-9"
          placeholder="Search by name, category, or description…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        {search && (
          <button
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => setSearch('')}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {canDrag && products.length > 1 && (
        <p className="text-xs text-muted-foreground mb-4 pl-1">
          Drag the <GripVertical className="inline h-3 w-3" /> handle to reorder. Changes save automatically.
        </p>
      )}
      {!canDrag && <div className="mb-4" />}

      {/* Product list */}
      {isLoading ? (
        <p className="text-muted-foreground">Loading...</p>
      ) : displayList.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {search ? 'No products match your search.' : 'No products yet. Click "Add Product" to create one.'}
        </p>
      ) : (
        <div className="space-y-3">
          {displayList.map((p, idx) => (
            <div
              key={p.id}
              draggable={canDrag}
              onDragStart={() => handleDragStart(idx)}
              onDragEnter={() => handleDragEnter(idx)}
              onDragEnd={handleDragEnd}
              onDragOver={e => e.preventDefault()}
              className={`rounded-xl bg-card border p-4 flex flex-wrap items-center justify-between gap-4 transition-all
                ${p.is_hidden ? 'opacity-50' : ''}
                ${canDrag ? 'cursor-auto' : ''}
                ${isDragging.current && dragFromIdx.current === idx ? 'opacity-40 scale-[0.98] shadow-lg' : ''}
              `}
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {/* Drag handle */}
                {canDrag && (
                  <div className="flex-shrink-0 cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none">
                    <GripVertical className="h-5 w-5" />
                  </div>
                )}

                {/* Thumbnail */}
                <div className="h-12 w-12 rounded-lg border bg-muted flex-shrink-0 overflow-hidden flex items-center justify-center">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <ImageIcon className="h-5 w-5 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className="font-medium">{p.name}</span>
                    {p.telugu_name && (
                      <span className="text-sm text-muted-foreground italic">{p.telugu_name}</span>
                    )}
                    {p.seasonal && <Badge variant="warning" className="text-[10px]">Seasonal</Badge>}
                    {p.is_hero && <Badge className="text-[10px] bg-amber-600">Signature</Badge>}
                    {p.is_hidden && <Badge variant="secondary" className="text-[10px]">Hidden</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {p.category} · {formatCurrency(p.price)} / {p.unit}
                  </p>
                  {p.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{p.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Existing toggles — preserved */}
                <Button
                  size="sm"
                  variant={p.in_stock ? 'default' : 'outline'}
                  onClick={() => toggle.mutate({ id: p.id, field: 'in_stock', value: !p.in_stock })}
                >
                  {p.in_stock ? '✓ In Stock' : '✗ Out of Stock'}
                </Button>
                <Button
                  size="sm"
                  variant={p.seasonal ? 'secondary' : 'outline'}
                  onClick={() => toggle.mutate({ id: p.id, field: 'seasonal', value: !p.seasonal })}
                >
                  {p.seasonal ? 'Seasonal' : 'Not Seasonal'}
                </Button>

                {/* Hide/Show toggle */}
                <Button
                  size="sm"
                  variant="outline"
                  title={p.is_hidden ? 'Show in store' : 'Hide from store'}
                  onClick={() => toggle.mutate({ id: p.id, field: 'is_hidden', value: !p.is_hidden })}
                >
                  {p.is_hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </Button>

                {/* Edit */}
                <Button size="sm" variant="outline" onClick={() => setEditProduct(p)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>

                {/* Delete */}
                <Button size="sm" variant="destructive" onClick={() => setDeleteId(p.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add modal */}
      {addOpen && (
        <ProductModal
          title="Add Product"
          initial={EMPTY}
          onClose={() => setAddOpen(false)}
          onSave={data => create.mutate(data)}
          saving={create.isPending}
        />
      )}

      {/* Edit modal */}
      {editProduct && (
        <ProductModal
          title="Edit Product"
          initial={productToForm(editProduct)}
          onClose={() => setEditProduct(null)}
          onSave={data => update.mutate({ id: editProduct.id, data })}
          saving={update.isPending}
        />
      )}

      {/* Delete confirmation */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-card border rounded-2xl p-6 w-full max-w-sm space-y-4">
            <h3 className="font-display text-lg font-bold">Delete Product?</h3>
            <p className="text-sm text-muted-foreground">
              This cannot be undone. The product will be permanently removed from the store.
            </p>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setDeleteId(null)}>Cancel</Button>
              <Button
                variant="destructive"
                onClick={() => remove.mutate(deleteId)}
                disabled={remove.isPending}
              >
                {remove.isPending ? 'Deleting…' : 'Delete'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
