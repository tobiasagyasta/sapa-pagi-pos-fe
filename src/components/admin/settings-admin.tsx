"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, inputClass } from "@/components/ui/field";
import { settingsApi } from "@/lib/api";
import type { ApiError, Settings } from "@/lib/types";

export function SettingsAdmin() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    settingsApi
      .get()
      .then(setSettings)
      .catch((error: ApiError) => setMessage(error.message));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!settings) return;
    try {
      const saved = await settingsApi.update({
        taxEnabled: settings.taxEnabled,
        taxPercentage: settings.taxPercentage,
      });
      setSettings(saved);
      setMessage("Pengaturan tersimpan");
    } catch (error) {
      setMessage((error as ApiError).message);
    }
  }

  return (
    <main className="mx-auto grid max-w-5xl gap-4 p-3 pb-8">
      <Card className="rounded-3xl">
        <CardHeader>
          <CardTitle>Pajak </CardTitle>
        </CardHeader>
        <CardContent>
          {settings ? (
            <form className="grid gap-4" onSubmit={save}>
              <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-secondary px-4 font-semibold">
                <input
                  type="checkbox"
                  checked={settings.taxEnabled}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      taxEnabled: event.target.checked,
                    })
                  }
                />
                Aktifkan pajak
              </label>
              <Field label="Persentase pajak">
                <input
                  className={inputClass("max-w-48")}
                  type="number"
                  min={0}
                  max={100}
                  value={settings.taxPercentage}
                  onChange={(event) =>
                    setSettings({
                      ...settings,
                      taxPercentage: Number(event.target.value),
                    })
                  }
                />
              </Field>
              <p className="text-sm text-foreground/70">
                Frontend hanya menampilkan. Perhitungan subtotal, pajak, dan
                total order tetap dilakukan backend.
              </p>
              <Button type="submit" className="h-12 w-full rounded-2xl sm:w-48">
                Simpan
              </Button>
            </form>
          ) : (
            <div>Memuat pengaturan...</div>
          )}
          {message ? (
            <p className="mt-3 text-sm font-semibold">{message}</p>
          ) : null}
        </CardContent>
      </Card>
    </main>
  );
}
