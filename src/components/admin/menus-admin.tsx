"use client"

import { FormEvent, useEffect, useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, inputClass } from "@/components/ui/field"
import { categoriesApi, menusApi } from "@/lib/api"
import { rupiah } from "@/lib/format"
import type { ApiError, Category, Menu } from "@/lib/types"

export function MenusAdmin() {
  const [menus, setMenus] = useState<Menu[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalMenus, setTotalMenus] = useState(0)
  const [loadingMenus, setLoadingMenus] = useState(false)
  const [categories, setCategories] = useState<Category[]>([])
  const [message, setMessage] = useState("")
  const [image, setImage] = useState<{ file: File; url: string } | null>(null)
  const [imageError, setImageError] = useState("")
  const [saving, setSaving] = useState(false)
  const [pendingId, setPendingId] = useState<string | null>(null)

  useEffect(() => {
    return () => { if (image) URL.revokeObjectURL(image.url) }
  }, [image])

  function selectImage(file?: File) {
    setImage(null)
    setImageError("")
    if (!file) return
    if (!file.size || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setImageError("Pilih gambar JPEG, PNG, atau WebP yang tidak kosong, maksimal 5 MB.")
      return
    }
    setImage({ file, url: URL.createObjectURL(file) })
  }
  const [form, setForm] = useState({ name: "", description: "", price: "", categoryId: "", isAvailable: true })

  useEffect(() => {
    let alive = true
    categoriesApi.list()
      .then((categoryData) => {
        if (!alive) return
        setCategories(categoryData)
        setForm((current) => ({ ...current, categoryId: current.categoryId || categoryData[0]?.id || "" }))
      })
      .catch((error: ApiError) => { if (alive) setMessage(error.message) })
    return () => { alive = false }
  }, [])

  async function load(targetPage = page) {
    setLoadingMenus(true)
    setMessage("")
    try {
      const menuResponse = await menusApi.list(targetPage)
      if (targetPage > 1 && !menuResponse.data.length && menuResponse.meta.totalPages < targetPage) {
        setPage(menuResponse.meta.totalPages || 1)
        return
      }
      setMenus(menuResponse.data)
      setTotalPages(menuResponse.meta.totalPages || 1)
      setTotalMenus(menuResponse.meta.total)
    } finally {
      setLoadingMenus(false)
    }
  }

  useEffect(() => {
    queueMicrotask(() => {
      load(page).catch((error: ApiError) => setMessage(error.message))
    })
  // Load the selected page when navigating; mutations call load explicitly.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (saving || imageError) return
    setSaving(true)
    setMessage("")
    try {
      const id = pendingId ?? (await menusApi.create({
        name: form.name,
        description: form.description || undefined,
        price: Number(form.price),
        categoryId: form.categoryId,
        isAvailable: form.isAvailable,
      })).id
      if (image) {
        try {
          await menusApi.uploadImage(id, image.file)
        } catch (error) {
          setPendingId(id)
          setMessage(`Gagal mengunggah gambar: ${(error as ApiError).message}`)
          return
        }
      }
      setPendingId(null)
      selectImage()
      setForm((current) => ({ ...current, name: "", description: "", price: "" }))
      await load().catch(() => setMessage("Menu tersimpan. Muat ulang halaman untuk memperbarui daftar."))
    } catch (error) {
      setMessage((error as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function toggle(menu: Menu) {
    await menusApi.update(menu.id, { isAvailable: !menu.isAvailable })
    await load()
  }

  async function remove(id: string) {
    await menusApi.remove(id)
    await load()
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-4 p-3 pb-8">
      <Card className="rounded-3xl">
        <CardHeader><CardTitle>Tambah menu</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={save}>
            <fieldset disabled={saving || !!pendingId} className="contents">
            <Field label="Nama">
              <input className={inputClass()} value={form.name} minLength={2} maxLength={160} required onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Harga rupiah">
              <input className={inputClass()} value={form.price} type="number" min={0} required onChange={(event) => setForm({ ...form, price: event.target.value })} />
            </Field>
            <Field label="Kategori">
              <select className={inputClass()} value={form.categoryId} required onChange={(event) => setForm({ ...form, categoryId: event.target.value })}>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </Field>
            <Field label="Deskripsi">
              <input className={inputClass()} value={form.description} maxLength={1000} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            </Field>
            </fieldset>
            <div className="col-span-full grid gap-2 rounded-2xl border border-dashed p-4">
              {pendingId && <p role="status">Menu sudah tersimpan.</p>}
              <label className="grid gap-2 text-sm font-semibold">
                Gambar menu (opsional)
                <span className="font-normal text-muted-foreground">JPEG, PNG, atau WebP · Maksimal 5 MB</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" disabled={saving}
                  className="sr-only peer"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    if (file) selectImage(file)
                    event.target.value = ""
                  }} />
                <span className="w-fit cursor-pointer rounded-xl bg-secondary px-4 py-2 peer-focus-visible:ring-2">
                  {image ? "Ganti gambar" : "Pilih gambar"}
                </span>
              </label>
              {imageError && <p role="alert" className="text-sm text-destructive">{imageError}</p>}
              {image && <div className="flex items-center gap-3">
                <Image src={image.url} alt="Pratinjau gambar menu" width={80} height={80} unoptimized className="size-20 rounded-xl object-cover" />
                <span className="truncate text-sm">{image.file.name}</span>
              </div>}
              {(image || imageError) && <Button type="button" variant="outline" disabled={saving} className="w-fit" onClick={() => selectImage()}>
                {image ? "Hapus gambar" : "Batalkan pilihan"}
              </Button>}
            </div>
            <label className="flex min-h-12 items-center gap-3 rounded-2xl bg-secondary px-4 font-semibold">
              <input type="checkbox" disabled={saving || !!pendingId} checked={form.isAvailable} onChange={(event) => setForm({ ...form, isAvailable: event.target.checked })} />
              Tersedia di POS
            </label>
            <Button type="submit" disabled={saving || !!imageError} className="h-12 rounded-2xl">
              {saving ? "Menyimpan…" : !pendingId ? "Simpan menu" : image ? "Unggah ulang" : "Lanjutkan tanpa gambar"}
            </Button>
          </form>
          {message ? <p role="alert" className="mt-3 text-sm font-semibold">{message}</p> : null}
        </CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {menus.map((menu) => (
          <Card key={menu.id} className="rounded-3xl" size="sm">
            <CardContent className="grid gap-3">
              <div className="flex gap-3">
                <div className="mr-auto">
                  <div className="font-black">{menu.name}</div>
                  <div className="text-sm text-foreground/70">{menu.category?.name} · {rupiah.format(menu.price)}</div>
                </div>
                <div className="text-sm font-bold">{menu.isAvailable ? "Aktif" : "Nonaktif"}</div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="h-11 flex-1 rounded-2xl" onClick={() => toggle(menu)}>
                  {menu.isAvailable ? "Nonaktifkan" : "Aktifkan"}
                </Button>
                <Button type="button" variant="destructive" className="h-11 rounded-2xl" onClick={() => remove(menu.id)}>
                  Hapus
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      {loadingMenus ? <p role="status">Memuat daftar menu…</p> : null}
      <div className="flex items-center justify-between gap-3">
        <Button type="button" variant="outline" disabled={loadingMenus || page <= 1}
          onClick={() => setPage((current) => current - 1)}>Sebelumnya</Button>
        <span className="text-sm">Halaman {page} dari {totalPages} · {totalMenus} menu</span>
        <Button type="button" variant="outline" disabled={loadingMenus || page >= totalPages}
          onClick={() => setPage((current) => current + 1)}>Berikutnya</Button>
      </div>
    </main>
  )
}
