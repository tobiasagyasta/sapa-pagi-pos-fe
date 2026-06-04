"use client"

import { FormEvent, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, inputClass } from "@/components/ui/field"
import { categoriesApi, menusApi } from "@/lib/api"
import { rupiah } from "@/lib/format"
import type { ApiError, Category, Menu } from "@/lib/types"
import { AdminPage } from "@/components/admin/categories-admin"

export function MenusAdmin() {
  const [menus, setMenus] = useState<Menu[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [message, setMessage] = useState("")
  const [form, setForm] = useState({ name: "", description: "", price: "", categoryId: "", isAvailable: true })

  async function load() {
    const [menuData, categoryData] = await Promise.all([menusApi.list(), categoriesApi.list()])
    setMenus(menuData)
    setCategories(categoryData)
    setForm((current) => ({ ...current, categoryId: current.categoryId || categoryData[0]?.id || "" }))
  }

  useEffect(() => {
    queueMicrotask(() => {
      load().catch((error: ApiError) => setMessage(error.message))
    })
  }, [])

  async function save(event: FormEvent) {
    event.preventDefault()
    setMessage("")
    try {
      await menusApi.create({
        name: form.name,
        description: form.description || undefined,
        price: Number(form.price),
        categoryId: form.categoryId,
        isAvailable: form.isAvailable,
      })
      setForm((current) => ({ ...current, name: "", description: "", price: "" }))
      await load()
    } catch (error) {
      setMessage((error as ApiError).message)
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
    <AdminPage title="Menu">
      <Card className="rounded-3xl">
        <CardHeader><CardTitle>Tambah menu</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={save}>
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
            <label className="flex min-h-12 items-center gap-3 rounded-2xl bg-secondary px-4 font-semibold">
              <input type="checkbox" checked={form.isAvailable} onChange={(event) => setForm({ ...form, isAvailable: event.target.checked })} />
              Tersedia di POS
            </label>
            <Button type="submit" className="h-12 rounded-2xl">Simpan menu</Button>
          </form>
          {message ? <p className="mt-3 text-sm font-semibold">{message}</p> : null}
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
    </AdminPage>
  )
}
