"use client"

import { FormEvent, useEffect, useState } from "react"
import { AdminPage } from "@/components/admin/categories-admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, inputClass } from "@/components/ui/field"
import { usersApi } from "@/lib/api"
import { formatDate } from "@/lib/format"
import type { ApiError, User, UserRole } from "@/lib/types"

const initialForm = { name: "", email: "", password: "", role: "CASHIER" as UserRole }

export function UsersAdmin() {
  const [users, setUsers] = useState<User[]>([])
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState("")
  const [saving, setSaving] = useState(false)

  async function load() {
    setUsers(await usersApi.list())
  }

  useEffect(() => {
    queueMicrotask(() => {
      load().catch((error: ApiError) => setMessage(error.message))
    })
  }, [])

  async function save(event: FormEvent) {
    event.preventDefault()
    setMessage("")
    setSaving(true)
    try {
      await usersApi.create(form)
      setForm(initialForm)
      setMessage("User berhasil dibuat")
      await load()
    } catch (error) {
      setMessage((error as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminPage title="User">
      <Card className="rounded-3xl">
        <CardHeader><CardTitle>Tambah user baru</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={save}>
            <Field label="Nama">
              <input className={inputClass()} value={form.name} minLength={2} maxLength={120} required onChange={(event) => setForm({ ...form, name: event.target.value })} />
            </Field>
            <Field label="Email">
              <input className={inputClass()} value={form.email} type="email" maxLength={180} required onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </Field>
            <Field label="Password">
              <input className={inputClass()} value={form.password} type="password" minLength={8} required onChange={(event) => setForm({ ...form, password: event.target.value })} />
            </Field>
            <Field label="Role">
              <select className={inputClass()} value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as UserRole })}>
                <option value="CASHIER">Kasir</option>
                <option value="ADMIN">Admin</option>
              </select>
            </Field>
            <Button type="submit" className="h-12 rounded-2xl md:col-span-2" disabled={saving}>
              {saving ? "Menyimpan..." : "Buat user"}
            </Button>
          </form>
          {message ? <p className="mt-3 text-sm font-semibold">{message}</p> : null}
        </CardContent>
      </Card>

      <div className="grid gap-3 md:grid-cols-2">
        {users.map((user) => (
          <Card key={user.id} className="rounded-3xl" size="sm">
            <CardContent className="grid gap-2">
              <div className="flex items-start gap-3">
                <div className="mr-auto">
                  <div className="font-black">{user.name}</div>
                  <div className="text-sm text-foreground/70">{user.email}</div>
                </div>
                <div className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">{user.role}</div>
              </div>
              <div className="text-xs text-foreground/60">
                {user.isActive ? "Aktif" : "Nonaktif"} · Dibuat {formatDate(user.createdAt)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AdminPage>
  )
}
