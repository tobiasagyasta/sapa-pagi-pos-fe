"use client"

import { FormEvent, useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, inputClass } from "@/components/ui/field"
import { authApi } from "@/lib/api"
import { saveSession } from "@/lib/auth"
import type { ApiError } from "@/lib/types"

export default function LoginPage() {
  const router = useRouter()
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)

  async function login(event: FormEvent) {
    event.preventDefault()
    const form = new FormData(event.currentTarget as HTMLFormElement)
    const email = String(form.get("email") ?? "")
    const password = String(form.get("password") ?? "")

    setLoading(true)
    setMessage("")
    try {
      const session = await authApi.login({ email, password })
      saveSession(session)
      router.replace("/")
    } catch (error) {
      setMessage((error as ApiError).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-md rounded-3xl">
        <CardHeader className="text-center">
          <CardTitle>
            <Image src="/ada-kitchen.png" alt="Ada Kitchen SCBD" width={192} height={111} className="mx-auto mb-4" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={login}>
            <Field label="Email">
              <input className={inputClass()} name="email" type="email" required />
            </Field>
            <Field label="Password">
              <input className={inputClass()} name="password" type="password" minLength={8} required />
            </Field>
            {message ? <div className="rounded-2xl bg-secondary p-3 text-sm font-semibold">{message}</div> : null}
            <Button type="submit" className="h-14 rounded-2xl text-base font-black" disabled={loading}>
              {loading ? "Memproses..." : "Masuk"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}
