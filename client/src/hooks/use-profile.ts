import { useQuery } from "@tanstack/react-query";
import type { UserProfile } from "@shared/schema";
import { useAuth } from "./use-auth";

async function fetchProfile(): Promise<UserProfile | null> {
  const response = await fetch("/api/profile", {
    credentials: "include",
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`${response.status}: ${response.statusText}`);
  }

  return response.json();
}

export function useProfile() {
  const { isAuthenticated } = useAuth();
  
  const { data: profile, isLoading } = useQuery<UserProfile | null>({
    queryKey: ["/api/profile"],
    queryFn: fetchProfile,
    enabled: isAuthenticated,
    retry: false,
    staleTime: 1000 * 60 * 5,
  });

  return {
    profile,
    isLoading,
    role: profile?.role || null,
    isAdmin: profile?.role === "admin",
    isStaff: profile?.role === "staff",
    isCourier: profile?.role === "courier",
    isStore: profile?.role === "store",
    isCustomer: profile?.role === "woman" || profile?.role === "man",
  };
}
