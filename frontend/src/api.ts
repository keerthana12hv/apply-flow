import type { Application } from "@/types"

const API_BASE_URL = "http://localhost:8080"

export async function getApplications(): Promise<Application[]> {
  const response = await fetch(`${API_BASE_URL}/api/applications`, {
    credentials: "include",
  })

  if (!response.ok) {
    throw new Error("Failed to load applications")
  }

  return response.json()
}

export async function syncApplications(): Promise<Application[]> {
  const response = await fetch(`${API_BASE_URL}/api/sync`, {
    credentials: "include",
  })

  if (!response.ok) {
    throw new Error("Failed to sync applications")
  }

  return response.json()
}

export function loginWithGoogle() {
  window.location.href = `${API_BASE_URL}/oauth2/authorization/google`
}