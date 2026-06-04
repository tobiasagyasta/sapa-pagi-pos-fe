"use client"

import { FormEvent, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, inputClass } from "@/components/ui/field"
import { categoriesApi } from "@/lib/api"
import type { ApiError, Category } from "@/lib/types"

export function CategoriesAdmin() {
  const [categories, setCategories] = useState<Category[]>([])
  const [name, setName] = useState("")
  const [message, setMessage] = useState("")

  async function load() {
    setCategories(await categoriesApi.list())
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
      await categoriesApi.create({ name })
      setName("")
      await load()
    } catch (error) {
      setMessage((error as ApiError).message)
    }
  }

  async function remove(id: string) {
    try {
      await categoriesApi.remove(id)
      await load()
    } catch (error) {
      setMessage((error as ApiError).message)
    }
  }

  return (
    <AdminPage title="Kategori">
      <Card className="rounded-3xl">
        <CardHeader><CardTitle>Tambah kategori</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-3 sm:grid-cols-[1fr_auto]" onSubmit={save}>
            <Field label="Nama">
              <input className={inputClass()} value={name} minLength={2} maxLength={120} required onChange={(event) => setName(event.target.value)} />
            </Field>
            <Button type="submit" className="h-12 self-end rounded-2xl px-6">Simpan</Button>
          </form>
          {message ? <p className="mt-3 text-sm font-semibold">{message}</p> : null}
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((category) => (
          <Card key={category.id} className="rounded-3xl" size="sm">
            <CardContent className="flex items-center gap-3">
              <div className="mr-auto font-bold">{category.name}</div>
              <Button type="button" variant="destructive" className="rounded-full" onClick={() => remove(category.id)}>
                Hapus
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </AdminPage>
  )
}

export function AdminPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto grid max-w-5xl gap-4 p-3 pb-8">
      <div className="rounded-3xl bg-accent p-5">
        <h1 className="text-2xl font-black">{title}</h1>
        <p className="text-sm text-foreground/70">Ringkas, touch-friendly, dan sesuai kontrak backend.</p>
      </div>
      {children}
    </main>
  )
}
