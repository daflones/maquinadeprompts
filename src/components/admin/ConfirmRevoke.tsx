"use client";
import { ConfirmBtn, useAdmin } from "./ui";

export function ConfirmRevoke({ id }: { id: string }) {
  const { call } = useAdmin();
  return <ConfirmBtn ask="Revogar?" onConfirm={() => call("DELETE", `/api/admin/eleven/${id}`, undefined, "Chave revogada")}>Revogar</ConfirmBtn>;
}
